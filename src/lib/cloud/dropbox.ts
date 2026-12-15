import { tr } from '../i18n';
import { upsertStorage } from '../storage';
import type { DropboxAuthConfig, StorageProfile, WebDavEntry } from '../types';
import {
  computeS256Challenge,
  generateRandomToken,
  launchAuthViaTab as launchSharedAuthViaTab,
} from './oauth-utils';
import type { CloudProvider } from './types';

export const DEFAULT_DROPBOX_APP_KEY = 'wua4uo3wjc14pym';

const AUTH_ENDPOINT = 'https://www.dropbox.com/oauth2/authorize';
const TOKEN_ENDPOINT = 'https://api.dropboxapi.com/oauth2/token';
const API_BASE = 'https://api.dropboxapi.com/2';
const CONTENT_BASE = 'https://content.dropboxapi.com/2';

const SIMPLE_UPLOAD_LIMIT = 8 * 1024 * 1024; // 8 MiB (Dropbox allows up to 150 MiB, chunk earlier for live progress)
const CHUNK_SIZE = 8 * 1024 * 1024; // 8 MiB per append_v2 chunk

/**
 * Dropbox requires HTTP header `Dropbox-API-Arg` to contain strictly ASCII JSON
 * (non-ASCII characters such as CJK filenames must be escaped as `\uXXXX`).
 */
function toDropboxHeaderJson(obj: unknown): string {
  return JSON.stringify(obj).replace(/[\u007f-\uffff]/g, (ch) =>
    `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

export function normalizeDropboxDir(dir: string): string {
  const segments = (dir || '')
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
  return segments.length ? `/${segments.join('/')}` : '/';
}

function toDropboxApiPath(dir: string): string {
  const norm = normalizeDropboxDir(dir);
  return norm === '/' ? '' : norm;
}

function launchAuthViaTab(authUrl: string, redirectUri: string): Promise<string> {
  return launchSharedAuthViaTab({
    authUrl,
    redirectUri,
    providerName: 'Dropbox',
    redirectFilterUrls: ['<all_urls>'],
    allowBeforeRequest: true,
  });
}

async function launchAuthFlow(authUrl: string, redirectUri: string): Promise<string> {
  if (chrome.identity?.launchWebAuthFlow) {
    try {
      const redirected = await new Promise<string>((resolve, reject) => {
        chrome.identity.launchWebAuthFlow({ url: authUrl, interactive: true }, (url) => {
          if (chrome.runtime.lastError || !url) {
            reject(new Error(chrome.runtime.lastError?.message || tr('rt.cloudAuthClosed', { name: 'Dropbox' })));
            return;
          }
          resolve(url);
        });
      });
      return redirected;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/cancel|did not approve|closed/i.test(msg)) {
        throw new Error(tr('rt.cloudAuthCanceled', { name: 'Dropbox' }));
      }
    }
  }
  return launchAuthViaTab(authUrl, redirectUri);
}

interface DropboxTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

async function exchangeToken(params: Record<string, string>): Promise<DropboxTokenResponse> {
  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });
  const json = (await res.json().catch(() => ({}))) as DropboxTokenResponse;
  if (!res.ok || !json.access_token) {
    throw new Error(
      json.error_description || json.error || `${tr('rt.cloudAuthNoCode', { name: 'Dropbox' })} (HTTP ${res.status})`,
    );
  }
  return json;
}

async function fetchDropboxAccount(
  accessToken: string,
): Promise<{ accountName?: string; accountEmail?: string }> {
  try {
    const res = await fetch(`${API_BASE}/users/get_current_account`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        email?: string;
        name?: { display_name?: string };
      };
      return {
        accountName: data.name?.display_name || undefined,
        accountEmail: data.email || undefined,
      };
    }
  } catch {
    // ignore profile lookup error
  }
  return {};
}

export function getDropboxRedirectUri(): string {
  return (
    chrome.identity?.getRedirectURL?.('dropbox') ||
    `https://${chrome.runtime.id}.chromiumapp.org/dropbox`
  );
}

export async function authenticateDropbox(
  customClientId?: string,
  forceReapprove = false,
): Promise<DropboxAuthConfig> {
  const clientId = (customClientId || '').trim() || DEFAULT_DROPBOX_APP_KEY;
  const redirectUri = getDropboxRedirectUri();
  const codeVerifier = generateRandomToken(48);
  const codeChallenge = await computeS256Challenge(codeVerifier);
  const state = generateRandomToken(24);

  const authParams = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    token_access_type: 'offline',
    state,
  });
  if (forceReapprove) {
    authParams.set('force_reapprove', 'true');
  }

  const redirectedUrl = await launchAuthFlow(`${AUTH_ENDPOINT}?${authParams.toString()}`, redirectUri);
  const parsed = new URL(redirectedUrl);
  const errCode = parsed.searchParams.get('error');
  if (errCode) {
    const errDesc = parsed.searchParams.get('error_description') || errCode;
    throw new Error(tr('rt.cloudAuthFailed', { name: 'Dropbox', error: errDesc }));
  }
  if (parsed.searchParams.get('state') !== state) {
    throw new Error(tr('rt.cloudAuthStateMismatch', { name: 'Dropbox' }));
  }
  const code = parsed.searchParams.get('code');
  if (!code) {
    throw new Error(tr('rt.cloudAuthNoCode', { name: 'Dropbox' }));
  }

  const tokenData = await exchangeToken({
    client_id: clientId,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
  });

  const accessToken = tokenData.access_token!;
  const expiresIn = Math.max(300, Number(tokenData.expires_in) || 14400);
  const account = await fetchDropboxAccount(accessToken);

  return {
    clientId,
    accessToken,
    refreshToken: tokenData.refresh_token,
    expiresAt: Date.now() + expiresIn * 1000,
    accountName: account.accountName,
    accountEmail: account.accountEmail,
  };
}

export async function ensureValidDropboxToken(profile: StorageProfile): Promise<string> {
  const cfg = profile.dropbox;
  if (!cfg?.accessToken) {
    throw new Error(tr('rt.cloudNotConnected', { name: 'Dropbox' }));
  }
  if (cfg.expiresAt > Date.now() + 120_000) {
    return cfg.accessToken;
  }
  if (!cfg.refreshToken) {
    await upsertStorage({
      ...profile,
      status: 'auth_expired',
      lastError: tr('rt.cloudExpired', { name: 'Dropbox' }),
    });
    throw new Error(tr('rt.cloudExpired', { name: 'Dropbox' }));
  }

  try {
    const refreshed = await exchangeToken({
      client_id: cfg.clientId || DEFAULT_DROPBOX_APP_KEY,
      grant_type: 'refresh_token',
      refresh_token: cfg.refreshToken,
    });
    const nextCfg: DropboxAuthConfig = {
      ...cfg,
      accessToken: refreshed.access_token!,
      refreshToken: refreshed.refresh_token || cfg.refreshToken,
      expiresAt: Date.now() + Math.max(300, Number(refreshed.expires_in) || 14400) * 1000,
    };
    await upsertStorage({
      ...profile,
      status: 'ready',
      lastError: undefined,
      dropbox: nextCfg,
    });
    return nextCfg.accessToken;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await upsertStorage({
      ...profile,
      status: 'auth_expired',
      lastError: msg,
    });
    throw new Error(tr('rt.cloudRefreshFailed', { name: 'Dropbox', error: msg }));
  }
}

async function parseDropboxError(res: Response, fallback: string): Promise<string> {
  try {
    const text = await res.text();
    try {
      const json = JSON.parse(text) as { error_summary?: string };
      if (json.error_summary) return `${fallback}：${json.error_summary}`;
    } catch {
      if (text) return `${fallback}：${text.slice(0, 160)}`;
    }
  } catch {
    // ignore
  }
  return `${fallback}（HTTP ${res.status}）`;
}

export async function listDropboxDir(profile: StorageProfile, dir: string): Promise<WebDavEntry[]> {
  const token = await ensureValidDropboxToken(profile);
  const apiPath = toDropboxApiPath(dir);

  const res = await fetch(`${API_BASE}/files/list_folder`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      path: apiPath,
      recursive: false,
      include_deleted: false,
      limit: 200,
    }),
  });

  if (res.status === 409) {
    const errText = await res.text().catch(() => '');
    if (errText.includes('not_found')) return [];
    throw new Error(`${tr('rt.cloudListFailed', { name: 'Dropbox' })}: ${errText.slice(0, 160)}`);
  }
  if (!res.ok) {
    throw new Error(await parseDropboxError(res, tr('rt.cloudListFailed', { name: 'Dropbox' })));
  }

  const json = (await res.json()) as {
    entries?: Array<{
      '.tag': 'file' | 'folder' | 'deleted';
      name: string;
      path_display?: string;
      path_lower?: string;
      size?: number;
      server_modified?: string;
    }>;
  };

  const entries: WebDavEntry[] = [];
  for (const item of json.entries ?? []) {
    if (item['.tag'] === 'deleted') continue;
    const isDir = item['.tag'] === 'folder';
    entries.push({
      name: item.name,
      path: item.path_display || item.path_lower || `${normalizeDropboxDir(dir)}/${item.name}`.replace(/\/+/g, '/'),
      isDir,
      size: isDir ? undefined : item.size,
      lastModified: item.server_modified,
    });
  }

  return entries.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name, 'zh-CN');
  });
}

export async function ensureDropboxDirWithToken(accessToken: string, dir: string): Promise<void> {
  const apiPath = toDropboxApiPath(dir);
  if (!apiPath) return;

  const res = await fetch(`${API_BASE}/files/create_folder_v2`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ path: apiPath, autorename: false }),
  });

  if (res.ok) return;
  if (res.status === 409) {
    const text = await res.text().catch(() => '');
    // Folder already exists — treat as success
    if (text.includes('conflict')) return;
  }
  throw new Error(await parseDropboxError(res, tr('rt.cloudMkdirFailed', { name: 'Dropbox', dir: apiPath })));
}

export async function ensureDropboxDir(profile: StorageProfile, dir: string): Promise<void> {
  const token = await ensureValidDropboxToken(profile);
  await ensureDropboxDirWithToken(token, dir);
}

export async function uploadToDropboxWithToken(
  accessToken: string,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  _contentType = 'application/octet-stream',
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ actualFilename: string; remotePath: string }> {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const cleanDir = normalizeDropboxDir(dir);
  await ensureDropboxDirWithToken(accessToken, cleanDir);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const blob =
    data instanceof Blob
      ? data
      : new Blob([data as BlobPart], { type: 'application/octet-stream' });
  const total = blob.size;
  const targetPath = `${cleanDir === '/' ? '' : cleanDir}/${filename}`;

  // Simple upload (<= 8 MiB)
  if (total <= SIMPLE_UPLOAD_LIMIT) {
    onProgress?.(0, total);
    const res = await fetch(`${CONTENT_BASE}/files/upload`, {
      method: 'POST',
      signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': toDropboxHeaderJson({
          path: targetPath,
          mode: 'add',
          autorename: true,
          mute: false,
        }),
      },
      body: blob,
    });
    if (!res.ok) {
      throw new Error(await parseDropboxError(res, tr('rt.cloudUploadFailed', { name: 'Dropbox' })));
    }
    onProgress?.(total, total);
    const meta = (await res.json().catch(() => ({}))) as { name?: string; path_display?: string };
    return {
      actualFilename: meta.name || filename,
      remotePath: meta.path_display || targetPath,
    };
  }

  // Chunked upload session (> 8 MiB, streams directly from OPFS disk Blob slice-by-slice)
  onProgress?.(0, total);
  const firstEnd = Math.min(CHUNK_SIZE, total);
  const startRes = await fetch(`${CONTENT_BASE}/files/upload_session/start`, {
    method: 'POST',
    signal,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/octet-stream',
      'Dropbox-API-Arg': toDropboxHeaderJson({ close: false }),
    },
    body: blob.slice(0, firstEnd),
  });
  if (!startRes.ok) {
    throw new Error(await parseDropboxError(startRes, tr('rt.cloudSessionFailed', { name: 'Dropbox' })));
  }
  const startJson = (await startRes.json()) as { session_id?: string };
  if (!startJson.session_id) {
    throw new Error(tr('rt.cloudSessionFailed', { name: 'Dropbox' }));
  }
  const sessionId = startJson.session_id;
  let offset = firstEnd;
  onProgress?.(offset, total);

  while (offset < total) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const end = Math.min(offset + CHUNK_SIZE, total);
    const isLast = end >= total;
    const chunkBlob = blob.slice(offset, end);

    if (!isLast) {
      const appendRes = await fetch(`${CONTENT_BASE}/files/upload_session/append_v2`, {
        method: 'POST',
        signal,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/octet-stream',
          'Dropbox-API-Arg': toDropboxHeaderJson({
            cursor: { session_id: sessionId, offset },
            close: false,
          }),
        },
        body: chunkBlob,
      });
      if (!appendRes.ok) {
        throw new Error(await parseDropboxError(appendRes, tr('rt.cloudChunkFailed', { name: 'Dropbox' })));
      }
      offset = end;
      onProgress?.(offset, total);
    } else {
      const finishRes = await fetch(`${CONTENT_BASE}/files/upload_session/finish`, {
        method: 'POST',
        signal,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/octet-stream',
          'Dropbox-API-Arg': toDropboxHeaderJson({
            cursor: { session_id: sessionId, offset },
            commit: {
              path: targetPath,
              mode: 'add',
              autorename: true,
              mute: false,
            },
          }),
        },
        body: chunkBlob,
      });
      if (!finishRes.ok) {
        throw new Error(await parseDropboxError(finishRes, tr('rt.cloudUploadFailed', { name: 'Dropbox' })));
      }
      onProgress?.(total, total);
      const meta = (await finishRes.json().catch(() => ({}))) as {
        name?: string;
        path_display?: string;
      };
      return {
        actualFilename: meta.name || filename,
        remotePath: meta.path_display || targetPath,
      };
    }
  }

  return { actualFilename: filename, remotePath: targetPath };
}

export async function uploadToDropbox(
  profile: StorageProfile,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  contentType = 'application/octet-stream',
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ actualFilename: string; remotePath: string }> {
  const token = await ensureValidDropboxToken(profile);
  return uploadToDropboxWithToken(token, dir, filename, data, contentType, onProgress, signal);
}

export async function readDropboxFile(
  profile: StorageProfile,
  remotePath: string,
): Promise<{ blob: Blob; contentType: string }> {
  const token = await ensureValidDropboxToken(profile);
  const res = await fetch(`${CONTENT_BASE}/files/download`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Dropbox-API-Arg': toDropboxHeaderJson({ path: remotePath }),
    },
  });
  if (!res.ok) {
    throw new Error(await parseDropboxError(res, tr('rt.cloudReadFailed', { name: 'Dropbox' })));
  }
  const blob = await res.blob();
  const ext = remotePath.split('.').pop()?.toLowerCase() || '';
  const guessedMime =
    ext === 'png'
      ? 'image/png'
      : ext === 'jpg' || ext === 'jpeg'
        ? 'image/jpeg'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'gif'
            ? 'image/gif'
            : ext === 'mp4'
              ? 'video/mp4'
              : ext === 'mp3'
                ? 'audio/mpeg'
                : ext === 'pdf'
                  ? 'application/pdf'
                  : 'application/octet-stream';
  return {
    blob,
    contentType: blob.type && blob.type !== 'application/octet-stream' ? blob.type : guessedMime,
  };
}

export const dropboxProvider: CloudProvider = {
  brand: 'dropbox',
  displayName: 'Dropbox',
  docSlug: 'dropbox',
  defaultDir: '/Savu',
  authMessageType: 'SAVU_DROPBOX_AUTH',
  excludedDnrDomains: ['api.dropboxapi.com', 'content.dropboxapi.com'],
  theme: {
    bannerBorder: 'border-[#0061ff]',
    bannerBg: 'bg-[#edf4ff]',
    bannerText: 'text-[#0044b3]',
    btnBg: 'bg-[#0061ff]',
    btnHover: 'hover:bg-[#004fd1]',
    badgeCls: 'bg-[#edf4ff] text-[#0061ff]',
  },
  localeKeys: {
    title: 'cloud.dbxTitle',
    reauthTitle: 'cloud.dbxReauthTitle',
    desc: 'cloud.dbxDesc',
    btnConnect: 'cloud.dbxBtnConnect',
    btnWait: 'cloud.dbxBtnWait',
    dirSet: 'cloud.dbxDirSet',
    fail: 'cloud.dbxFail',
    viewDocKey: 'storage.viewGuide',
  },
  getHomeUrl: () => 'https://www.dropbox.com/home',
  getAccountHint: (profile) => profile.dropbox?.accountEmail,
  async connectAndBuildProfile({ clientId, storageId, setAsDefault, existingList }) {
    const authConfig = await authenticateDropbox(clientId, Boolean(storageId));
    const existing = storageId
      ? existingList.find((s) => s.id === storageId)
      : existingList.find(
          (s) =>
            s.kind === 'cloud' &&
            s.brand === 'dropbox' &&
            authConfig.accountEmail &&
            s.dropbox?.accountEmail === authConfig.accountEmail,
        );
    const id = existing?.id || `dropbox_${Date.now()}`;
    const label = authConfig.accountName
      ? `Dropbox (${authConfig.accountName})`
      : authConfig.accountEmail
        ? `Dropbox (${authConfig.accountEmail.split('@')[0]})`
        : 'Dropbox';
    const makeDefault = setAsDefault ?? existing?.isDefault ?? true;
    const profile: StorageProfile = {
      id,
      name: existing?.name || label,
      kind: 'cloud',
      brand: 'dropbox',
      defaultDir: existing?.defaultDir || '/Savu',
      isDefault: makeDefault,
      readOnly: false,
      status: 'ready',
      lastError: undefined,
      dropbox: authConfig,
    };
    return { profile, makeDefault };
  },
  ensureValidToken: ensureValidDropboxToken,
  listDir: listDropboxDir,
  ensureDir: ensureDropboxDir,
  upload: uploadToDropbox,
  uploadWithToken: uploadToDropboxWithToken,
  readFile: readDropboxFile,
};
