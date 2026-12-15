import { tr } from '../i18n';
import { upsertStorage } from '../storage';
import type { BaiduAuthConfig, StorageProfile, WebDavEntry } from '../types';
import { launchAuthViaTab as launchSharedAuthViaTab } from './oauth-utils';
import type { CloudProvider } from './types';

export const DEFAULT_BAIDU_APP_KEY = '634N9a3ZRemAI0Wtbws54QZmEmOakqVT';
export const BAIDU_APP_ROOT = '/apps/Savu';

const AUTH_ENDPOINT = 'https://openapi.baidu.com/oauth/2.0/authorize';
const PAN_API_BASE = 'https://pan.baidu.com/rest/2.0/xpan';
const SUPERFILE_UPLOAD_URL = 'https://d.pcs.baidu.com/rest/2.0/pcs/superfile2';

// Standard Baidu Netdisk slice size across all account tiers (4 MiB)
const CHUNK_SIZE = 4 * 1024 * 1024;
const BAIDU_UA = 'pan.baidu.com';

// Dedicated DNR session rule ID range (outside background.ts 9500..9980 range)
let nextBaiduUaRuleId = 9981;

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const MD5_K = Array.from({ length: 64 }, (_, i) =>
  Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0,
);

/**
 * Pure TypeScript RFC 1321 MD5 digest (hex lowercase).
 * Required by Baidu Netdisk's chunked `block_list` upload contract since Web Crypto omits MD5.
 */
export function md5Hex(input: Uint8Array): string {
  const origLen = input.length;
  const bitLenLo = (origLen << 3) >>> 0;
  const bitLenHi = (origLen >>> 29) >>> 0;
  const padLen = ((55 - (origLen % 64)) + 64) % 64;
  const totalLen = origLen + 1 + padLen + 8;
  const buf = new Uint8Array(totalLen);
  buf.set(input, 0);
  buf[origLen] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(totalLen - 8, bitLenLo, true);
  view.setUint32(totalLen - 4, bitLenHi, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  const m = new Uint32Array(16);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let j = 0; j < 16; j++) {
      m[j] = view.getUint32(offset + j * 4, true);
    }

    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;

    for (let i = 0; i < 64; i++) {
      let f = 0;
      let g = 0;
      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }

      const sum = (a + f + MD5_K[i] + m[g]) >>> 0;
      const rot = MD5_S[i];
      const rotated = ((sum << rot) | (sum >>> (32 - rot))) >>> 0;
      a = d;
      d = c;
      c = b;
      b = (b + rotated) >>> 0;
    }

    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return Array.from(out, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateRandomState(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Normalizes a Savu-facing Baidu Netdisk directory path relative to `/apps/Savu`.
 * Always returns `/` for root or `/sub/dir` without trailing slash.
 */
export function normalizeBaiduDir(dir: string): string {
  let clean = (dir || '').trim().replace(/\\/g, '/');
  // Strip explicit sandbox prefix if a caller passed an absolute API path
  const lower = clean.toLowerCase();
  const rootLower = BAIDU_APP_ROOT.toLowerCase();
  if (lower === rootLower) {
    return '/';
  }
  if (lower.startsWith(`${rootLower}/`)) {
    clean = clean.slice(BAIDU_APP_ROOT.length);
  }
  const segments = clean
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
  return segments.length ? `/${segments.join('/')}` : '/';
}

/**
 * Converts a Savu-facing directory or file path into the full Baidu sandbox path (`/apps/Savu/...`).
 */
export function toBaiduApiPath(dir: string): string {
  const norm = normalizeBaiduDir(dir);
  return norm === '/' ? BAIDU_APP_ROOT : `${BAIDU_APP_ROOT}${norm}`;
}

/**
 * Converts a full Baidu sandbox path (`/apps/Savu/...`) back into Savu-facing relative path (`/...`).
 */
export function fromBaiduApiPath(apiPath: string): string {
  return normalizeBaiduDir(apiPath);
}

export function parseBaiduAuthRedirect(
  redirectedUrl: string,
  expectedState?: string,
): { accessToken: string; expiresIn: number } {
  const parsed = new URL(redirectedUrl);
  const hashStr = parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash;
  const hashParams = new URLSearchParams(hashStr);
  const queryParams = parsed.searchParams;

  const error = hashParams.get('error') || queryParams.get('error');
  if (error) {
    const desc =
      hashParams.get('error_description') || queryParams.get('error_description') || error;
    throw new Error(tr('rt.cloudAuthFailed', { name: 'Baidu Netdisk', error: desc }));
  }

  const returnedState = hashParams.get('state') || queryParams.get('state');
  if (expectedState && returnedState && returnedState !== expectedState) {
    throw new Error(tr('rt.cloudAuthStateMismatch', { name: 'Baidu Netdisk' }));
  }

  const accessToken = hashParams.get('access_token') || queryParams.get('access_token');
  if (!accessToken) {
    throw new Error(tr('rt.cloudAuthNoCode', { name: 'Baidu Netdisk' }));
  }

  const expiresRaw = Number(hashParams.get('expires_in') || queryParams.get('expires_in'));
  // Baidu implicit tokens default to 30 days (2592000s)
  const expiresIn = Number.isFinite(expiresRaw) && expiresRaw > 0 ? expiresRaw : 2592000;
  return { accessToken, expiresIn };
}

function hasBaiduAuthParams(url: string, redirectUri: string): boolean {
  if (!url.startsWith(redirectUri)) return false;
  return (
    url.includes('access_token=') ||
    url.includes('error=') ||
    url.includes('error_description=')
  );
}

function launchBaiduAuthViaTab(authUrl: string, redirectUri: string): Promise<string> {
  return launchSharedAuthViaTab({
    authUrl,
    redirectUri,
    providerName: 'Baidu Netdisk',
    redirectFilterUrls: ['https://openapi.baidu.com/*', 'https://passport.baidu.com/*'],
    allowBeforeRequest: false,
    matchUrl: (url) => hasBaiduAuthParams(url, redirectUri),
  });
}

async function fetchBaiduUserInfo(
  accessToken: string,
): Promise<{ accountName?: string; accountId?: string }> {
  try {
    const res = await fetch(
      `${PAN_API_BASE}/nas?method=uinfo&access_token=${encodeURIComponent(accessToken)}`,
    );
    if (!res.ok) return {};
    const data = (await res.json()) as {
      errno?: number;
      baidu_name?: string;
      netdisk_name?: string;
      uk?: number;
    };
    if (data.errno && data.errno !== 0) return {};
    const accountName = (data.netdisk_name || data.baidu_name || '').trim() || undefined;
    const accountId = data.uk ? String(data.uk) : accountName;
    return { accountName, accountId };
  } catch {
    return {};
  }
}

/**
 * Interactive Baidu Netdisk OAuth 2.0 Implicit Grant (`response_type=token`, zero backend / zero client_secret).
 */
export async function authenticateBaidu(
  clientId = DEFAULT_BAIDU_APP_KEY,
  forcePrompt = false,
): Promise<BaiduAuthConfig> {
  const effectiveClientId = (clientId || DEFAULT_BAIDU_APP_KEY).trim();
  const redirectUri = chrome.identity.getRedirectURL('baidu');
  const state = generateRandomState();

  const authUrl = new URL(AUTH_ENDPOINT);
  authUrl.searchParams.set('response_type', 'token');
  authUrl.searchParams.set('client_id', effectiveClientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', 'basic,netdisk');
  authUrl.searchParams.set('display', 'page');
  authUrl.searchParams.set('state', state);
  if (forcePrompt) {
    authUrl.searchParams.set('force_login', '1');
  }

  let redirectedUrl: string | undefined;
  try {
    if (chrome.identity?.launchWebAuthFlow) {
      redirectedUrl = await new Promise<string>((resolve, reject) => {
        chrome.identity.launchWebAuthFlow(
          { url: authUrl.toString(), interactive: true },
          (callbackUrl) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
              return;
            }
            if (!callbackUrl) {
              reject(new Error(tr('rt.cloudAuthCanceled', { name: 'Baidu Netdisk' })));
              return;
            }
            resolve(callbackUrl);
          },
        );
      });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // If the user explicitly closed the popup, surface cancel immediately; otherwise fall back to tab flow
    if (/user did not approve|canceled|cancelled/i.test(msg)) {
      throw new Error(tr('rt.cloudAuthCanceled', { name: 'Baidu Netdisk' }));
    }
  }

  if (!redirectedUrl) {
    redirectedUrl = await launchBaiduAuthViaTab(authUrl.toString(), redirectUri);
  }

  const { accessToken, expiresIn } = parseBaiduAuthRedirect(redirectedUrl, state);
  const { accountName, accountId } = await fetchBaiduUserInfo(accessToken);

  return {
    clientId: effectiveClientId,
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
    accountName,
    accountId,
  };
}

function isBaiduAuthExpiredErrno(errno?: number): boolean {
  return errno === -6 || errno === 111 || errno === 110;
}

async function markBaiduAuthExpired(profile: StorageProfile): Promise<never> {
  const errMsg = tr('rt.cloudExpired', { name: 'Baidu Netdisk' });
  await upsertStorage({ ...profile, status: 'auth_expired', lastError: errMsg }, false);
  throw new Error(errMsg);
}

/**
 * Validates that the Baidu Netdisk implicit access token is still active.
 * Implicit tokens last 30 days and cannot be refreshed silently; expired tokens prompt re-authorization.
 */
export async function ensureValidBaiduToken(profile: StorageProfile): Promise<string> {
  const cfg = profile.baidu;
  if (!cfg?.accessToken) {
    throw new Error(tr('rt.cloudNotConnected', { name: 'Baidu Netdisk' }));
  }
  const now = Date.now();
  if (cfg.expiresAt > now + 5 * 60 * 1000) {
    return cfg.accessToken;
  }
  return markBaiduAuthExpired(profile);
}

function formatBaiduError(prefix: string, errno?: number, errmsg?: string): string {
  const detail = errmsg ? `${errmsg} (errno ${errno})` : `errno ${errno ?? 'unknown'}`;
  return `${prefix} (${detail})`;
}

/**
 * Temporarily injects `User-Agent: pan.baidu.com` via MV3 declarativeNetRequest session rules.
 * Required by Baidu Netdisk's `filemetas` & `dlink` download endpoints.
 */
async function withBaiduDownloadUserAgent<T>(fn: () => Promise<T>): Promise<T> {
  if (!chrome.declarativeNetRequest?.updateSessionRules) {
    return fn();
  }
  const id = nextBaiduUaRuleId++;
  if (nextBaiduUaRuleId > 9995) nextBaiduUaRuleId = 9981;

  try {
    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [id],
      addRules: [
        {
          id,
          priority: 10,
          action: {
            type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
            requestHeaders: [
              {
                header: 'User-Agent',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: BAIDU_UA,
              },
            ],
          },
          condition: {
            requestDomains: ['pan.baidu.com', 'd.pcs.baidu.com', 'baidupcs.com'],
            resourceTypes: [
              chrome.declarativeNetRequest.ResourceType.XMLHTTPREQUEST,
              chrome.declarativeNetRequest.ResourceType.OTHER,
            ],
          },
        },
      ],
    });
  } catch {
    return fn();
  }

  try {
    return await fn();
  } finally {
    try {
      await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [id] });
    } catch {
      // ignore cleanup error
    }
  }
}

async function createSingleBaiduDirWithToken(accessToken: string, apiPath: string): Promise<void> {
  const body = new URLSearchParams({
    path: apiPath,
    size: '0',
    isdir: '1',
    rtype: '0',
  });
  const res = await fetch(
    `${PAN_API_BASE}/file?method=create&access_token=${encodeURIComponent(accessToken)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    },
  );
  if (!res.ok) {
    throw new Error(tr('rt.cloudMkdirFailed', { name: 'Baidu Netdisk', dir: apiPath }));
  }
  const data = (await res.json()) as { errno?: number; errmsg?: string };
  // errno 0 = created, -8 = directory already exists
  if (data.errno === 0 || data.errno === -8) return;
  if (isBaiduAuthExpiredErrno(data.errno)) {
    throw new Error(tr('rt.cloudExpired', { name: 'Baidu Netdisk' }));
  }
  throw new Error(
    formatBaiduError(
      tr('rt.cloudMkdirFailed', { name: 'Baidu Netdisk', dir: apiPath }),
      data.errno,
      data.errmsg,
    ),
  );
}

/**
 * Ensures nested folders inside `/apps/Savu` exist.
 */
export async function ensureBaiduDir(profile: StorageProfile, dir: string): Promise<void> {
  const token = await ensureValidBaiduToken(profile);
  const norm = normalizeBaiduDir(dir);
  try {
    // Always ensure `/apps/Savu` exists first
    await createSingleBaiduDirWithToken(token, BAIDU_APP_ROOT);
    if (norm === '/') return;

    const segments = norm.split('/').filter(Boolean);
    let current = BAIDU_APP_ROOT;
    for (const seg of segments) {
      current = `${current}/${seg}`;
      await createSingleBaiduDirWithToken(token, current);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg === tr('rt.cloudExpired', { name: 'Baidu Netdisk' })) {
      await markBaiduAuthExpired(profile);
    }
    throw err;
  }
}

interface BaiduListItem {
  fs_id: number;
  path: string;
  server_filename: string;
  size: number;
  isdir: number;
  server_mtime?: number;
}

async function listBaiduDirRaw(
  accessToken: string,
  apiDir: string,
): Promise<{ items: BaiduListItem[]; errno: number; errmsg?: string }> {
  const url = new URL(`${PAN_API_BASE}/file`);
  url.searchParams.set('method', 'list');
  url.searchParams.set('dir', apiDir);
  url.searchParams.set('order', 'name');
  url.searchParams.set('limit', '1000');
  url.searchParams.set('access_token', accessToken);

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`${tr('rt.cloudListFailed', { name: 'Baidu Netdisk' })} (HTTP ${res.status})`);
  }
  const data = (await res.json()) as {
    errno?: number;
    errmsg?: string;
    list?: BaiduListItem[];
  };
  return {
    items: data.list || [],
    errno: data.errno ?? 0,
    errmsg: data.errmsg,
  };
}

/**
 * Lists files and folders inside a Baidu Netdisk Savu sandbox directory.
 */
export async function listBaiduDir(
  profile: StorageProfile,
  dir: string,
): Promise<WebDavEntry[]> {
  const token = await ensureValidBaiduToken(profile);
  const apiDir = toBaiduApiPath(dir);
  let { items, errno, errmsg } = await listBaiduDirRaw(token, apiDir);

  if (isBaiduAuthExpiredErrno(errno)) {
    await markBaiduAuthExpired(profile);
  }

  // Fresh Baidu accounts may not have `/apps/Savu` created yet (errno -9)
  if (errno === -9 && apiDir === BAIDU_APP_ROOT) {
    try {
      await createSingleBaiduDirWithToken(token, BAIDU_APP_ROOT);
    } catch {
      // ignore if lazily created later on first upload
    }
    return [];
  }

  if (errno === -9) {
    return [];
  }

  if (errno !== 0) {
    throw new Error(
      formatBaiduError(tr('rt.cloudListFailed', { name: 'Baidu Netdisk' }), errno, errmsg),
    );
  }

  return items.map((item) => ({
    name: item.server_filename,
    path: fromBaiduApiPath(item.path),
    isDir: item.isdir === 1,
    size: item.isdir === 1 ? undefined : item.size,
    lastModified: item.server_mtime ? new Date(item.server_mtime * 1000).toISOString() : undefined,
  }));
}

async function toBlob(data: Blob | ArrayBuffer | Uint8Array, mime: string): Promise<Blob> {
  if (data instanceof Blob) return data;
  if (data instanceof Uint8Array) {
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    return new Blob([copy.buffer], { type: mime || 'application/octet-stream' });
  }
  return new Blob([data], { type: mime || 'application/octet-stream' });
}

/**
 * Uploads binary data to Baidu Netdisk via the official 3-step `precreate` -> `superfile2` -> `create` API.
 * Slices blobs at 4 MiB so large OPFS video uploads keep JS memory footprint tiny.
 */
export async function uploadToBaiduWithToken(
  accessToken: string,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  mime = 'application/octet-stream',
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ actualFilename: string; remotePath: string }> {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const blob = await toBlob(data, mime);
  const totalSize = blob.size;
  const apiDir = toBaiduApiPath(dir);
  const remoteApiPath = `${apiDir}/${filename}`;

  const chunkCount = Math.max(1, Math.ceil(totalSize / CHUNK_SIZE));
  const blockList: string[] = [];

  for (let i = 0; i < chunkCount; i++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const start = i * CHUNK_SIZE;
    const end = Math.min(totalSize, start + CHUNK_SIZE);
    const sliceBuf = await blob.slice(start, end).arrayBuffer();
    blockList.push(md5Hex(new Uint8Array(sliceBuf)));
  }

  // Step 1: Precreate
  const precreateBody = new URLSearchParams({
    path: remoteApiPath,
    size: String(totalSize),
    isdir: '0',
    autoinit: '1',
    rtype: '1',
    block_list: JSON.stringify(blockList),
  });
  const preRes = await fetch(
    `${PAN_API_BASE}/file?method=precreate&access_token=${encodeURIComponent(accessToken)}`,
    {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: precreateBody.toString(),
    },
  );
  if (!preRes.ok) {
    throw new Error(
      `${tr('rt.cloudSessionFailed', { name: 'Baidu Netdisk' })} (HTTP ${preRes.status})`,
    );
  }
  const preData = (await preRes.json()) as {
    errno?: number;
    errmsg?: string;
    uploadid?: string;
    return_type?: number;
    block_list?: number[];
    info?: { path?: string };
  };
  if (isBaiduAuthExpiredErrno(preData.errno)) {
    throw new Error(tr('rt.cloudExpired', { name: 'Baidu Netdisk' }));
  }
  if (preData.errno !== 0) {
    throw new Error(
      formatBaiduError(
        tr('rt.cloudSessionFailed', { name: 'Baidu Netdisk' }),
        preData.errno,
        preData.errmsg,
      ),
    );
  }

  // Rapid upload hit (return_type === 2 means file is already finalized on Baidu servers)
  if (preData.return_type === 2) {
    onProgress?.(totalSize, totalSize);
    const finalRelPath = fromBaiduApiPath(preData.info?.path || remoteApiPath);
    const actualFilename = finalRelPath.split('/').filter(Boolean).pop() || filename;
    return {
      actualFilename,
      remotePath: finalRelPath,
    };
  }

  const uploadId = preData.uploadid;
  if (!uploadId) {
    throw new Error(tr('rt.cloudSessionFailed', { name: 'Baidu Netdisk' }));
  }

  // Step 2: Upload needed chunks via superfile2
  const partsToUpload =
    Array.isArray(preData.block_list) && preData.block_list.length > 0
      ? preData.block_list
      : Array.from({ length: chunkCount }, (_, i) => i);

  let uploadedBytes = 0;
  for (const partseq of partsToUpload) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const start = partseq * CHUNK_SIZE;
    const end = Math.min(totalSize, start + CHUNK_SIZE);
    const chunkBlob = blob.slice(start, end);

    const uploadUrl = new URL(SUPERFILE_UPLOAD_URL);
    uploadUrl.searchParams.set('method', 'upload');
    uploadUrl.searchParams.set('access_token', accessToken);
    uploadUrl.searchParams.set('type', 'tmpfile');
    uploadUrl.searchParams.set('path', remoteApiPath);
    uploadUrl.searchParams.set('uploadid', uploadId);
    uploadUrl.searchParams.set('partseq', String(partseq));

    const form = new FormData();
    form.append('file', chunkBlob, filename);

    const chunkRes = await fetch(uploadUrl.toString(), {
      method: 'POST',
      signal,
      body: form,
    });
    if (!chunkRes.ok) {
      throw new Error(
        `${tr('rt.cloudChunkFailed', { name: 'Baidu Netdisk' })} (HTTP ${chunkRes.status})`,
      );
    }
    const chunkData = (await chunkRes.json()) as {
      md5?: string;
      error_code?: number;
      error_msg?: string;
    };
    if (chunkData.error_code) {
      throw new Error(
        formatBaiduError(
          tr('rt.cloudChunkFailed', { name: 'Baidu Netdisk' }),
          chunkData.error_code,
          chunkData.error_msg,
        ),
      );
    }

    uploadedBytes = Math.min(totalSize, uploadedBytes + (end - start));
    // Reserve final 2% for commit step
    onProgress?.(Math.min(uploadedBytes, Math.max(0, totalSize - 1)), totalSize);
  }

  // Step 3: Commit / create final file
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const createBody = new URLSearchParams({
    path: remoteApiPath,
    size: String(totalSize),
    isdir: '0',
    rtype: '1',
    uploadid: uploadId,
    block_list: JSON.stringify(blockList),
  });
  const createRes = await fetch(
    `${PAN_API_BASE}/file?method=create&access_token=${encodeURIComponent(accessToken)}`,
    {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: createBody.toString(),
    },
  );
  if (!createRes.ok) {
    throw new Error(
      `${tr('rt.cloudUploadFailed', { name: 'Baidu Netdisk' })} (HTTP ${createRes.status})`,
    );
  }
  const createData = (await createRes.json()) as {
    errno?: number;
    errmsg?: string;
    path?: string;
  };
  if (isBaiduAuthExpiredErrno(createData.errno)) {
    throw new Error(tr('rt.cloudExpired', { name: 'Baidu Netdisk' }));
  }
  if (createData.errno !== 0) {
    throw new Error(
      formatBaiduError(
        tr('rt.cloudUploadFailed', { name: 'Baidu Netdisk' }),
        createData.errno,
        createData.errmsg,
      ),
    );
  }

  onProgress?.(totalSize, totalSize);
  const finalRelPath = fromBaiduApiPath(createData.path || remoteApiPath);
  const actualFilename = finalRelPath.split('/').filter(Boolean).pop() || filename;
  return {
    actualFilename,
    remotePath: finalRelPath,
  };
}

/**
 * High-level Baidu Netdisk upload helper using a StorageProfile.
 */
export async function uploadToBaidu(
  profile: StorageProfile,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  mime = 'application/octet-stream',
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ actualFilename: string; remotePath: string }> {
  const token = await ensureValidBaiduToken(profile);
  try {
    return await uploadToBaiduWithToken(token, dir, filename, data, mime, onProgress, signal);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg === tr('rt.cloudExpired', { name: 'Baidu Netdisk' })) {
      await markBaiduAuthExpired(profile);
    }
    throw err;
  }
}

/**
 * Downloads a file from Baidu Netdisk (for cross-web upload reuse & preview).
 * Resolves `fs_id` -> `filemetas` (`dlink=1`) -> downloads with `User-Agent: pan.baidu.com` via DNR.
 */
export async function readBaiduFile(
  profile: StorageProfile,
  remotePath: string,
): Promise<{ blob: Blob; contentType: string }> {
  const token = await ensureValidBaiduToken(profile);
  const normPath = normalizeBaiduDir(remotePath);
  const slashIdx = normPath.lastIndexOf('/');
  const parentRel = slashIdx <= 0 ? '/' : normPath.slice(0, slashIdx);
  const fileName = normPath.slice(slashIdx + 1);
  const targetApiPath = toBaiduApiPath(normPath);

  const { items, errno, errmsg } = await listBaiduDirRaw(token, toBaiduApiPath(parentRel));
  if (isBaiduAuthExpiredErrno(errno)) {
    await markBaiduAuthExpired(profile);
  }
  if (errno !== 0) {
    throw new Error(
      formatBaiduError(tr('rt.cloudReadFailed', { name: 'Baidu Netdisk' }), errno, errmsg),
    );
  }

  const matched =
    items.find((it) => it.path === targetApiPath) ||
    items.find((it) => it.server_filename === fileName && it.isdir === 0);
  if (!matched) {
    throw new Error(`${tr('rt.cloudReadFailed', { name: 'Baidu Netdisk' })} (not found)`);
  }

  return withBaiduDownloadUserAgent(async () => {
    const metaUrl = new URL(`${PAN_API_BASE}/multimedia`);
    metaUrl.searchParams.set('method', 'filemetas');
    metaUrl.searchParams.set('access_token', token);
    metaUrl.searchParams.set('fsids', JSON.stringify([matched.fs_id]));
    metaUrl.searchParams.set('dlink', '1');

    const metaRes = await fetch(metaUrl.toString());
    if (!metaRes.ok) {
      throw new Error(
        `${tr('rt.cloudReadFailed', { name: 'Baidu Netdisk' })} (HTTP ${metaRes.status})`,
      );
    }
    const metaData = (await metaRes.json()) as {
      errno?: number;
      errmsg?: string;
      list?: Array<{ dlink?: string }>;
    };
    if (isBaiduAuthExpiredErrno(metaData.errno)) {
      await markBaiduAuthExpired(profile);
    }
    const dlink = metaData.list?.[0]?.dlink;
    if (metaData.errno !== 0 || !dlink) {
      throw new Error(
        formatBaiduError(
          tr('rt.cloudReadFailed', { name: 'Baidu Netdisk' }),
          metaData.errno,
          metaData.errmsg,
        ),
      );
    }

    const sep = dlink.includes('?') ? '&' : '?';
    const dlRes = await fetch(`${dlink}${sep}access_token=${encodeURIComponent(token)}`);
    if (!dlRes.ok) {
      throw new Error(
        `${tr('rt.cloudReadFailed', { name: 'Baidu Netdisk' })} (HTTP ${dlRes.status})`,
      );
    }
    const buf = await dlRes.arrayBuffer();
    const contentType = dlRes.headers.get('content-type') || 'application/octet-stream';
    return { blob: new Blob([buf], { type: contentType }), contentType };
  });
}

export const baiduProvider: CloudProvider = {
  brand: 'baidu',
  displayName: 'Baidu Netdisk',
  docSlug: 'baidu',
  defaultDir: '/',
  authMessageType: 'SAVU_BAIDU_AUTH',
  excludedDnrDomains: [
    'pan.baidu.com',
    'd.pcs.baidu.com',
    'c.pcs.baidu.com',
    'baidupcs.com',
    'openapi.baidu.com',
  ],
  theme: {
    bannerBorder: 'border-[#06a7ff]',
    bannerBg: 'bg-[#ecf8ff]',
    bannerText: 'text-[#0369a1]',
    btnBg: 'bg-[#06a7ff]',
    btnHover: 'hover:bg-[#0284c7]',
    badgeCls: 'bg-[#ecf8ff] text-[#0369a1]',
  },
  localeKeys: {
    title: 'cloud.bdTitle',
    reauthTitle: 'cloud.bdReauthTitle',
    desc: 'cloud.bdDesc',
    btnConnect: 'cloud.bdBtnConnect',
    btnWait: 'cloud.bdBtnWait',
    dirSet: 'cloud.bdDirSet',
    fail: 'cloud.bdFail',
    viewDocKey: 'storage.viewGuide',
  },
  getHomeUrl: (profile) =>
    `https://pan.baidu.com/disk/main#/index?category=all&path=${encodeURIComponent(toBaiduApiPath(profile.defaultDir || '/'))}`,
  getAccountHint: (profile) => profile.baidu?.accountName,
  async connectAndBuildProfile({ clientId, storageId, setAsDefault, existingList }) {
    const authConfig = await authenticateBaidu(clientId, Boolean(storageId));
    const existing = storageId
      ? existingList.find((s) => s.id === storageId)
      : existingList.find(
          (s) =>
            s.kind === 'cloud' &&
            s.brand === 'baidu' &&
            authConfig.accountId &&
            s.baidu?.accountId === authConfig.accountId,
        );
    const id = existing?.id || `baidu_${Date.now()}`;
    const label = authConfig.accountName
      ? `Baidu Netdisk (${authConfig.accountName})`
      : 'Baidu Netdisk';
    const makeDefault = setAsDefault ?? existing?.isDefault ?? true;
    const profile: StorageProfile = {
      id,
      name: existing?.name || label,
      kind: 'cloud',
      brand: 'baidu',
      defaultDir: existing?.defaultDir || '/',
      isDefault: makeDefault,
      readOnly: false,
      status: 'ready',
      lastError: undefined,
      baidu: authConfig,
    };
    return { profile, makeDefault };
  },
  ensureValidToken: ensureValidBaiduToken,
  listDir: listBaiduDir,
  ensureDir: ensureBaiduDir,
  upload: uploadToBaidu,
  uploadWithToken: uploadToBaiduWithToken,
  readFile: readBaiduFile,
};
