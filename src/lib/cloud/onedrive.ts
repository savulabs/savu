import { tr } from '../i18n';
import { upsertStorage } from '../storage';
import type { OneDriveAuthConfig, StorageProfile, WebDavEntry } from '../types';
import { computeS256Challenge, generateRandomToken, launchAuthViaTab } from './oauth-utils';
import type { CloudProvider } from './types';

export const DEFAULT_ONEDRIVE_CLIENT_ID = 'f9addfbd-cf15-4c87-bca2-6cfe27564c25';

const AUTH_ENDPOINT = 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize';
const TOKEN_ENDPOINT = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
const GRAPH_BASE = 'https://graph.microsoft.com/v1.0';
const ONEDRIVE_SCOPES = 'Files.ReadWrite User.Read offline_access';

const SIMPLE_UPLOAD_LIMIT = 4 * 1024 * 1024; // 4 MiB Microsoft Graph limit
const CHUNK_SIZE = 320 * 1024 * 10; // 3,276,800 bytes (must be a multiple of 320 KiB)

export function normalizeOneDriveDir(dir: string): string {
  const segments = (dir || '')
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
  return segments.length ? `/${segments.join('/')}` : '/';
}

function encodeGraphSegments(remotePath: string): string {
  return remotePath
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => encodeURIComponent(s))
    .join('/');
}

function buildGraphItemUrl(remotePath: string, suffix = ''): string {
  const encoded = encodeGraphSegments(remotePath);
  if (!encoded) {
    return `${GRAPH_BASE}/me/drive/root${suffix}`;
  }
  return `${GRAPH_BASE}/me/drive/root:/${encoded}:${suffix}`;
}

function launchNormalTabAuthFlow(authUrl: string, redirectUri: string): Promise<string> {
  return launchAuthViaTab({
    authUrl,
    redirectUri,
    providerName: 'OneDrive',
    redirectFilterUrls: ['<all_urls>'],
    allowBeforeRequest: true,
  });
}

function formatAzureError(code: string, desc?: string, redirectUri?: string): string {
  const raw = `${code} ${desc || ''}`;
  if (/AADSTS50011/i.test(raw)) {
    return tr('rt.odRedirectMismatch', { uri: redirectUri || '' });
  }
  if (/AADSTS700016/i.test(raw)) {
    return tr('rt.odInvalidClient');
  }
  if (/AADSTS9002326|AADSTS9002327/i.test(raw)) {
    return tr('rt.odSpaRequired');
  }
  if (/access_denied/i.test(raw)) {
    return tr('rt.odDenied');
  }
  return desc ? `${code}: ${desc}` : code;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

async function exchangeToken(
  params: Record<string, string>,
  redirectUri?: string,
): Promise<TokenResponse> {
  const body = new URLSearchParams(params);
  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });
  const json = (await res.json().catch(() => ({}))) as TokenResponse;
  if (!res.ok || !json.access_token) {
    throw new Error(
      formatAzureError(
        json.error || `HTTP_${res.status}`,
        json.error_description || tr('rt.cloudAuthNoCode', { name: 'OneDrive' }),
        redirectUri,
      ),
    );
  }
  return json;
}

async function fetchUserProfile(
  accessToken: string,
): Promise<{ accountName?: string; accountEmail?: string }> {
  try {
    const res = await fetch(`${GRAPH_BASE}/me?$select=displayName,mail,userPrincipalName`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        displayName?: string;
        mail?: string;
        userPrincipalName?: string;
      };
      return {
        accountName: data.displayName || undefined,
        accountEmail: data.mail || data.userPrincipalName || undefined,
      };
    }
  } catch {
    // Fallback to drive owner info below
  }

  try {
    const res = await fetch(`${GRAPH_BASE}/me/drive?$select=owner`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        owner?: { user?: { displayName?: string; email?: string } };
      };
      return {
        accountName: data.owner?.user?.displayName || undefined,
        accountEmail: data.owner?.user?.email || undefined,
      };
    }
  } catch {
    // ignore
  }
  return {};
}

export async function authenticateOneDrive(
  customClientId?: string,
  forceAccountSelect = false,
): Promise<OneDriveAuthConfig> {
  const clientId = (customClientId || '').trim() || DEFAULT_ONEDRIVE_CLIENT_ID;
  const redirectUri =
    chrome.identity?.getRedirectURL?.() || `https://${chrome.runtime.id}.chromiumapp.org/`;
  const codeVerifier = generateRandomToken(48);
  const codeChallenge = await computeS256Challenge(codeVerifier);
  const state = generateRandomToken(24);

  const authParams = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    response_mode: 'query',
    scope: ONEDRIVE_SCOPES,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state,
    ...(forceAccountSelect ? { prompt: 'select_account' } : {}),
  });

  const callbackUrl = await launchNormalTabAuthFlow(
    `${AUTH_ENDPOINT}?${authParams.toString()}`,
    redirectUri,
  );
  const parsed = new URL(callbackUrl);
  const search = parsed.searchParams;
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));

  const errCode = search.get('error') || hashParams.get('error');
  if (errCode) {
    const errDesc = search.get('error_description') || hashParams.get('error_description') || '';
    throw new Error(formatAzureError(errCode, errDesc, redirectUri));
  }

  const returnedState = search.get('state') || hashParams.get('state');
  if (returnedState !== state) {
    throw new Error(tr('rt.cloudAuthStateMismatch', { name: 'OneDrive' }));
  }

  const code = search.get('code') || hashParams.get('code');
  if (!code) {
    throw new Error(tr('rt.cloudAuthNoCode', { name: 'OneDrive' }));
  }

  const token = await exchangeToken(
    {
      client_id: clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
      scope: ONEDRIVE_SCOPES,
    },
    redirectUri,
  );

  const profileInfo = await fetchUserProfile(token.access_token);
  const expiresInSec = typeof token.expires_in === 'number' ? token.expires_in : 3600;

  return {
    clientId,
    accessToken: token.access_token,
    refreshToken: token.refresh_token,
    expiresAt: Date.now() + expiresInSec * 1000,
    accountEmail: profileInfo.accountEmail,
    accountName: profileInfo.accountName,
  };
}

export async function ensureValidOneDriveToken(profile: StorageProfile): Promise<string> {
  const auth = profile.onedrive;
  if (!auth?.accessToken) {
    throw new Error(tr('rt.cloudNotConnected', { name: 'OneDrive' }));
  }

  // Still valid with 2-minute buffer
  if (Date.now() < auth.expiresAt - 120_000) {
    return auth.accessToken;
  }

  if (!auth.refreshToken) {
    await upsertStorage({
      ...profile,
      status: 'auth_expired',
      lastError: tr('rt.cloudExpired', { name: 'OneDrive' }),
    });
    throw new Error(tr('rt.cloudExpired', { name: 'OneDrive' }));
  }

  try {
    const refreshed = await exchangeToken({
      client_id: auth.clientId || DEFAULT_ONEDRIVE_CLIENT_ID,
      grant_type: 'refresh_token',
      refresh_token: auth.refreshToken,
      scope: ONEDRIVE_SCOPES,
    });
    const expiresInSec = typeof refreshed.expires_in === 'number' ? refreshed.expires_in : 3600;
    const nextAuth: OneDriveAuthConfig = {
      ...auth,
      accessToken: refreshed.access_token,
      refreshToken: refreshed.refresh_token || auth.refreshToken,
      expiresAt: Date.now() + expiresInSec * 1000,
    };
    await upsertStorage({
      ...profile,
      status: 'ready',
      lastError: undefined,
      onedrive: nextAuth,
    });
    return nextAuth.accessToken;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await upsertStorage({
      ...profile,
      status: 'auth_expired',
      lastError: msg,
    });
    throw new Error(tr('rt.cloudRefreshFailed', { name: 'OneDrive', error: msg }));
  }
}

interface GraphDriveItem {
  id: string;
  name: string;
  size?: number;
  lastModifiedDateTime?: string;
  folder?: { childCount?: number };
  file?: { mimeType?: string };
  '@microsoft.graph.downloadUrl'?: string;
}

async function parseGraphError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { code?: string; message?: string } };
    if (body?.error?.message) {
      return `${fallback}（${body.error.code || res.status}: ${body.error.message}）`;
    }
  } catch {
    // ignore
  }
  return `${fallback}（HTTP ${res.status}）`;
}

export async function listOneDriveDir(
  profile: StorageProfile,
  dir: string,
): Promise<WebDavEntry[]> {
  const token = await ensureValidOneDriveToken(profile);
  const cleanDir = normalizeOneDriveDir(dir);
  const endpoint = `${buildGraphItemUrl(cleanDir, '/children')}?$select=id,name,size,folder,file,lastModifiedDateTime&$top=200`;

  const res = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    throw new Error(tr('rt.cloudExpired', { name: 'OneDrive' }));
  }
  if (!res.ok) {
    throw new Error(await parseGraphError(res, tr('rt.cloudListFailed', { name: 'OneDrive' })));
  }

  const data = (await res.json()) as { value?: GraphDriveItem[] };
  const basePrefix = cleanDir === '/' ? '' : cleanDir;

  const entries: WebDavEntry[] = (data.value ?? []).map((item) => ({
    name: item.name,
    path: `${basePrefix}/${item.name}`,
    isDir: Boolean(item.folder),
    size: item.size,
    lastModified: item.lastModifiedDateTime,
    contentType: item.file?.mimeType,
  }));

  return entries.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name, 'zh-CN');
  });
}

export async function ensureOneDriveDirWithToken(
  accessToken: string,
  dir: string,
): Promise<void> {
  const segments = normalizeOneDriveDir(dir).split('/').filter(Boolean);
  let parentPath = '';

  for (const seg of segments) {
    const createEndpoint = buildGraphItemUrl(parentPath || '/', '/children');
    const res = await fetch(createEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: seg,
        folder: {},
        '@microsoft.graph.conflictBehavior': 'fail',
      }),
    });

    // 201 Created = newly created, 409 Conflict = folder already exists
    if (!res.ok && res.status !== 409) {
      throw new Error(await parseGraphError(res, tr('rt.cloudMkdirFailed', { name: 'OneDrive', dir: seg })));
    }
    parentPath += `/${seg}`;
  }
}

export async function ensureOneDriveDir(profile: StorageProfile, dir: string): Promise<void> {
  const token = await ensureValidOneDriveToken(profile);
  await ensureOneDriveDirWithToken(token, dir);
}

export async function uploadToOneDriveWithToken(
  accessToken: string,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  contentType = 'application/octet-stream',
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ actualFilename: string; remotePath: string }> {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const cleanDir = normalizeOneDriveDir(dir);
  await ensureOneDriveDirWithToken(accessToken, cleanDir);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const blob =
    data instanceof Blob
      ? data
      : new Blob([data as BlobPart], { type: contentType || 'application/octet-stream' });
  const total = blob.size;

  const basePrefix = cleanDir === '/' ? '' : cleanDir;
  const targetPath = `${basePrefix}/${filename}`;

  // Simple upload (<= 4 MiB)
  if (total <= SIMPLE_UPLOAD_LIMIT) {
    onProgress?.(0, total);
    const endpoint = `${buildGraphItemUrl(targetPath, '/content')}?@microsoft.graph.conflictBehavior=rename`;
    const res = await fetch(endpoint, {
      method: 'PUT',
      signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': contentType || 'application/octet-stream',
      },
      body: blob,
    });
    if (!res.ok) {
      throw new Error(await parseGraphError(res, tr('rt.cloudUploadFailed', { name: 'OneDrive' })));
    }
    onProgress?.(total, total);
    const item = (await res.json().catch(() => ({}))) as Partial<GraphDriveItem>;
    const actualFilename = item.name || filename;
    return {
      actualFilename,
      remotePath: `${basePrefix}/${actualFilename}`,
    };
  }

  // Resumable chunked upload session (> 4 MiB, streams directly from disk-backed OPFS Blob slice-by-slice)
  onProgress?.(0, total);
  const sessionRes = await fetch(buildGraphItemUrl(targetPath, '/createUploadSession'), {
    method: 'POST',
    signal,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      item: {
        '@microsoft.graph.conflictBehavior': 'rename',
        name: filename,
      },
    }),
  });
  if (!sessionRes.ok) {
    throw new Error(await parseGraphError(sessionRes, tr('rt.cloudSessionFailed', { name: 'OneDrive' })));
  }
  const session = (await sessionRes.json()) as { uploadUrl?: string };
  if (!session.uploadUrl) {
    throw new Error(tr('rt.cloudSessionFailed', { name: 'OneDrive' }));
  }

  let offset = 0;
  let createdItem: Partial<GraphDriveItem> | null = null;

  while (offset < total) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const end = Math.min(offset + CHUNK_SIZE, total);
    const chunkBlob = blob.slice(offset, end);
    const chunkRes = await fetch(session.uploadUrl, {
      method: 'PUT',
      signal,
      headers: {
        'Content-Range': `bytes ${offset}-${end - 1}/${total}`,
      },
      body: chunkBlob,
    });

    if (chunkRes.status === 200 || chunkRes.status === 201) {
      createdItem = (await chunkRes.json().catch(() => ({}))) as Partial<GraphDriveItem>;
      onProgress?.(total, total);
      break;
    }
    if (chunkRes.status !== 202) {
      throw new Error(await parseGraphError(chunkRes, tr('rt.cloudChunkFailed', { name: 'OneDrive' })));
    }
    offset = end;
    onProgress?.(offset, total);
  }

  const actualFilename = createdItem?.name || filename;
  return {
    actualFilename,
    remotePath: `${basePrefix}/${actualFilename}`,
  };
}

export async function uploadToOneDrive(
  profile: StorageProfile,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  contentType = 'application/octet-stream',
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ actualFilename: string; remotePath: string }> {
  const token = await ensureValidOneDriveToken(profile);
  return uploadToOneDriveWithToken(token, dir, filename, data, contentType, onProgress, signal);
}

export async function readOneDriveFile(
  profile: StorageProfile,
  remotePath: string,
): Promise<{ blob: Blob; contentType: string }> {
  const token = await ensureValidOneDriveToken(profile);
  const metaEndpoint = `${buildGraphItemUrl(remotePath)}?$select=id,name,file,@microsoft.graph.downloadUrl`;
  const metaRes = await fetch(metaEndpoint, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!metaRes.ok) {
    throw new Error(await parseGraphError(metaRes, tr('rt.cloudReadFailed', { name: 'OneDrive' })));
  }
  const meta = (await metaRes.json()) as GraphDriveItem;
  const downloadUrl = meta['@microsoft.graph.downloadUrl'];

  const fileRes = downloadUrl
    ? await fetch(downloadUrl)
    : await fetch(buildGraphItemUrl(remotePath, '/content'), {
        headers: { Authorization: `Bearer ${token}` },
      });

  if (!fileRes.ok) {
    throw new Error(`${tr('rt.cloudReadFailed', { name: 'OneDrive' })} (HTTP ${fileRes.status})`);
  }
  const blob = await fileRes.blob();
  const contentType =
    meta.file?.mimeType || fileRes.headers.get('content-type') || blob.type || 'application/octet-stream';
  return { blob, contentType };
}

export const onedriveProvider: CloudProvider = {
  brand: 'onedrive',
  displayName: 'OneDrive',
  docSlug: 'onedrive',
  defaultDir: '/Savu',
  authMessageType: 'SAVU_ONEDRIVE_AUTH',
  excludedDnrDomains: [
    'graph.microsoft.com',
    'login.microsoftonline.com',
    'api.onedrive.com',
    '1drv.com',
    'sharepoint.com',
    'live.com',
  ],
  theme: {
    bannerBorder: 'border-[#0078d4]',
    bannerBg: 'bg-[#eef6fc]',
    bannerText: 'text-[#0b4f8a]',
    btnBg: 'bg-[#0078d4]',
    btnHover: 'hover:bg-[#0063b1]',
    badgeCls: 'bg-[#eef6fc] text-[#0078d4]',
  },
  localeKeys: {
    title: 'cloud.odTitle',
    reauthTitle: 'cloud.odReauthTitle',
    desc: 'cloud.odDesc',
    btnConnect: 'cloud.odBtnConnect',
    btnWait: 'cloud.odBtnWait',
    dirSet: 'cloud.odDirSet',
    fail: 'cloud.odFail',
    viewDocKey: 'cloud.viewDoc',
  },
  getHomeUrl: () => 'https://onedrive.live.com/',
  getAccountHint: (profile) => profile.onedrive?.accountEmail,
  async connectAndBuildProfile({ clientId, storageId, setAsDefault, existingList }) {
    const authConfig = await authenticateOneDrive(clientId, Boolean(storageId));
    const existing = storageId
      ? existingList.find((s) => s.id === storageId)
      : existingList.find(
          (s) =>
            s.kind === 'cloud' &&
            s.brand === 'onedrive' &&
            authConfig.accountEmail &&
            s.onedrive?.accountEmail === authConfig.accountEmail,
        );
    const id = existing?.id || `onedrive_${Date.now()}`;
    const label = authConfig.accountName
      ? `OneDrive (${authConfig.accountName})`
      : authConfig.accountEmail
        ? `OneDrive (${authConfig.accountEmail.split('@')[0]})`
        : 'OneDrive';
    const makeDefault = setAsDefault ?? existing?.isDefault ?? true;
    const profile: StorageProfile = {
      id,
      name: existing?.name || label,
      kind: 'cloud',
      brand: 'onedrive',
      defaultDir: existing?.defaultDir || '/Savu',
      isDefault: makeDefault,
      readOnly: false,
      status: 'ready',
      lastError: undefined,
      onedrive: authConfig,
    };
    return { profile, makeDefault };
  },
  ensureValidToken: ensureValidOneDriveToken,
  listDir: listOneDriveDir,
  ensureDir: ensureOneDriveDir,
  upload: uploadToOneDrive,
  uploadWithToken: uploadToOneDriveWithToken,
  readFile: readOneDriveFile,
};
