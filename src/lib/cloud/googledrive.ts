import { tr } from '../i18n';
import { upsertStorage } from '../storage';
import type { GoogleDriveAuthConfig, StorageProfile, WebDavEntry } from '../types';
import {
  generateRandomToken,
  launchAuthViaTab as launchSharedAuthViaTab,
} from './oauth-utils';
import type { CloudProvider } from './types';

const DEV_GOOGLE_CHROME_CLIENT_ID =
  '169248673292-mrnvn5dke058sl1lf3askav5hcalpfk1.apps.googleusercontent.com';
const STORE_GOOGLE_CHROME_CLIENT_ID =
  '169248673292-v90a0cksp557odkqmvl375t2pdqv1qi0.apps.googleusercontent.com';
export const DEFAULT_GOOGLE_CHROME_CLIENT_ID =
  typeof __SAVU_FLAVOR__ !== 'undefined' && __SAVU_FLAVOR__ === 'chrome-store'
    ? STORE_GOOGLE_CHROME_CLIENT_ID
    : DEV_GOOGLE_CHROME_CLIENT_ID;
export const DEFAULT_GOOGLE_WEB_CLIENT_ID =
  '169248673292-hf0o34ohb7b5qh9vh4lb1vplsldrplt8.apps.googleusercontent.com';

export const GOOGLE_DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'];

const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

// Must be a multiple of 256 KiB per Google Drive resumable upload specification
const CHUNK_SIZE = 8 * 1024 * 1024; // 8 MiB

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function normalizeGoogleDriveDir(dir: string): string {
  const segments = (dir || '')
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
  return segments.length ? `/${segments.join('/')}` : '/';
}

export function getGoogleDriveRedirectUri(): string {
  return (
    chrome.identity?.getRedirectURL?.('google') ||
    `https://${chrome.runtime.id}.chromiumapp.org/google`
  );
}

function generateState(): string {
  return generateRandomToken(24);
}

async function fetchGoogleUserInfo(
  accessToken: string,
): Promise<{ accountName?: string; accountEmail?: string }> {
  try {
    const res = await fetch(
      `${DRIVE_API_BASE}/about?fields=user(displayName,emailAddress)`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        user?: { displayName?: string; emailAddress?: string };
      };
      return {
        accountName: data.user?.displayName || undefined,
        accountEmail: data.user?.emailAddress || undefined,
      };
    }
  } catch {
    // ignore
  }
  return {};
}

const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const MISSING_DRIVE_SCOPE_ERROR =
  tr('rt.gdScopeMissing');

async function hasDriveScope(accessToken: string, grantedScopesRaw?: string): Promise<boolean> {
  const check = (raw: string) =>
    raw
      .split(/\s+/)
      .some(
        (s) =>
          s === DRIVE_FILE_SCOPE ||
          s === 'https://www.googleapis.com/auth/drive' ||
          s === 'https://www.googleapis.com/auth/drive.appdata',
      );

  if (grantedScopesRaw) {
    return check(grantedScopesRaw);
  }
  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
    );
    if (res.ok) {
      const info = (await res.json()) as { scope?: string };
      if (typeof info.scope === 'string') {
        return check(info.scope);
      }
    }
  } catch {
    // If tokeninfo is unreachable, do not block auth; Drive API will validate
  }
  return true;
}

async function revokeGoogleToken(accessToken: string): Promise<void> {
  if (!accessToken) return;
  try {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(accessToken)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  } catch {
    // ignore
  }
}

async function getChromeAuthToken(interactive: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive, scopes: GOOGLE_DRIVE_SCOPES }, (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message || tr('rt.cloudAuthFailed', { name: 'Google Drive', error: 'Chrome Identity' })));
        return;
      }
      const token = typeof result === 'string' ? result : (result as { token?: string } | undefined)?.token;
      if (!token) {
        reject(new Error(tr('rt.cloudAuthNoCode', { name: 'Google Drive' })));
        return;
      }
      resolve(token);
    });
  });
}

async function removeChromeCachedToken(token: string): Promise<void> {
  if (!chrome.identity?.removeCachedAuthToken || !token) return;
  await new Promise<void>((resolve) => {
    chrome.identity.removeCachedAuthToken({ token }, () => resolve());
  });
}

function launchAuthViaTab(authUrl: string, redirectUri: string): Promise<string> {
  return launchSharedAuthViaTab({
    authUrl,
    redirectUri,
    providerName: 'Google Drive',
    redirectFilterUrls: ['<all_urls>'],
    allowBeforeRequest: false,
  });
}

async function authenticateViaWebOAuth(
  webClientId: string,
  forceAccountSelect: boolean,
): Promise<GoogleDriveAuthConfig> {
  const redirectUri = getGoogleDriveRedirectUri();
  const state = generateState();
  const params = new URLSearchParams({
    client_id: webClientId,
    redirect_uri: redirectUri,
    response_type: 'token',
    scope: GOOGLE_DRIVE_SCOPES.join(' '),
    include_granted_scopes: 'true',
    state,
  });
  if (forceAccountSelect) {
    params.set('prompt', 'consent select_account');
  }

  const authUrl = `${AUTH_ENDPOINT}?${params.toString()}`;
  let redirectedUrl: string;
  if (chrome.identity?.launchWebAuthFlow) {
    try {
      redirectedUrl = await new Promise<string>((resolve, reject) => {
        chrome.identity.launchWebAuthFlow({ url: authUrl, interactive: true }, (url) => {
          if (chrome.runtime.lastError || !url) {
            reject(new Error(chrome.runtime.lastError?.message || tr('rt.cloudAuthClosed', { name: 'Google Drive' })));
            return;
          }
          resolve(url);
        });
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/cancel|did not approve|closed/i.test(msg)) {
        throw new Error(tr('rt.cloudAuthCanceled', { name: 'Google Drive' }));
      }
      redirectedUrl = await launchAuthViaTab(authUrl, redirectUri);
    }
  } else {
    redirectedUrl = await launchAuthViaTab(authUrl, redirectUri);
  }

  const parsed = new URL(redirectedUrl);
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  const errCode = hashParams.get('error') || parsed.searchParams.get('error');
  if (errCode) {
    throw new Error(tr('rt.cloudAuthFailed', { name: 'Google Drive', error: errCode }));
  }
  if (hashParams.get('state') !== state) {
    throw new Error(tr('rt.cloudAuthStateMismatch', { name: 'Google Drive' }));
  }
  const accessToken = hashParams.get('access_token');
  if (!accessToken) {
    throw new Error(tr('rt.cloudAuthNoCode', { name: 'Google Drive' }));
  }
  const grantedScope = hashParams.get('scope') || undefined;
  if (!(await hasDriveScope(accessToken, grantedScope))) {
    await revokeGoogleToken(accessToken);
    throw new Error(MISSING_DRIVE_SCOPE_ERROR);
  }
  const expiresIn = Math.max(300, Number(hashParams.get('expires_in')) || 3600);
  const userInfo = await fetchGoogleUserInfo(accessToken);

  return {
    authMode: 'web_oauth',
    clientId: webClientId,
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
    accountName: userInfo.accountName,
    accountEmail: userInfo.accountEmail,
  };
}

/**
 * Dual-mode Google Drive authentication:
 * 1. Tries native `chrome.identity.getAuthToken` first on Chrome (silent auto-refresh forever).
 * 2. Automatically falls back to standard Web OAuth (`launchWebAuthFlow`) on Edge / Brave / Arc
 *    or when the user supplies a custom Web Client ID.
 */
export async function authenticateGoogleDrive(
  customWebClientId?: string,
  forceAccountSelect = false,
  previousToken?: string,
): Promise<GoogleDriveAuthConfig> {
  const customTrimmed = (customWebClientId || '').trim();
  const useCustomWeb = Boolean(customTrimmed && customTrimmed !== DEFAULT_GOOGLE_WEB_CLIENT_ID);

  if (!useCustomWeb && typeof chrome.identity?.getAuthToken === 'function') {
    let insufficientScopeErr: Error | null = null;
    try {
      if (forceAccountSelect && previousToken) {
        await removeChromeCachedToken(previousToken);
        await revokeGoogleToken(previousToken);
      }
      const token = await getChromeAuthToken(true);
      if (!(await hasDriveScope(token))) {
        await removeChromeCachedToken(token);
        await revokeGoogleToken(token);
        insufficientScopeErr = new Error(MISSING_DRIVE_SCOPE_ERROR);
        throw insufficientScopeErr;
      }
      const userInfo = await fetchGoogleUserInfo(token);
      return {
        authMode: 'chrome_identity',
        clientId: DEFAULT_GOOGLE_CHROME_CLIENT_ID,
        accessToken: token,
        expiresAt: Date.now() + 50 * 60 * 1000,
        accountName: userInfo.accountName,
        accountEmail: userInfo.accountEmail,
      };
    } catch (err) {
      if (insufficientScopeErr) {
        throw insufficientScopeErr;
      }
      const msg = err instanceof Error ? err.message : String(err);
      if (/cancel|did not approve|user did not/i.test(msg)) {
        throw new Error(tr('rt.cloudAuthCanceled', { name: 'Google Drive' }));
      }
      // Edge / Brave / Arc or non-signed Chrome fall back seamlessly to Web OAuth
    }
  }

  return authenticateViaWebOAuth(customTrimmed || DEFAULT_GOOGLE_WEB_CLIENT_ID, forceAccountSelect);
}

export async function ensureValidGoogleDriveToken(profile: StorageProfile): Promise<string> {
  const cfg = profile.googledrive;
  if (!cfg?.accessToken) {
    throw new Error(tr('rt.cloudNotConnected', { name: 'Google Drive' }));
  }
  if (cfg.expiresAt > Date.now() + 120_000) {
    return cfg.accessToken;
  }

  // Chrome native identity silently refreshes tokens without user interaction
  if (cfg.authMode === 'chrome_identity' && typeof chrome.identity?.getAuthToken === 'function') {
    try {
      await removeChromeCachedToken(cfg.accessToken);
      const refreshed = await getChromeAuthToken(false);
      const nextCfg: GoogleDriveAuthConfig = {
        ...cfg,
        accessToken: refreshed,
        expiresAt: Date.now() + 50 * 60 * 1000,
      };
      await upsertStorage({
        ...profile,
        status: 'ready',
        lastError: undefined,
        googledrive: nextCfg,
      });
      return refreshed;
    } catch {
      // Fall through to mark auth_expired
    }
  }

  await upsertStorage({
    ...profile,
    status: 'auth_expired',
    lastError: tr('rt.cloudExpired', { name: 'Google Drive' }),
  });
  throw new Error(tr('rt.cloudExpired', { name: 'Google Drive' }));
}

async function parseGoogleError(res: Response, fallback: string): Promise<string> {
  try {
    const json = (await res.json()) as { error?: { message?: string } };
    if (json.error?.message) {
      if (/insufficient authentication scopes/i.test(json.error.message)) {
        return tr('rt.gdScopeHint', { fallback });
      }
      return `${fallback}：${json.error.message}`;
    }
  } catch {
    // ignore
  }
  return `${fallback}（HTTP ${res.status}）`;
}

async function findChildByName(
  accessToken: string,
  parentId: string,
  name: string,
  onlyFolders: boolean,
): Promise<{ id: string; name: string; mimeType?: string } | null> {
  const qParts = [
    `'${escapeDriveQueryValue(parentId)}' in parents`,
    `name = '${escapeDriveQueryValue(name)}'`,
    'trashed = false',
  ];
  if (onlyFolders) {
    qParts.push(`mimeType = '${FOLDER_MIME}'`);
  }
  const params = new URLSearchParams({
    q: qParts.join(' and '),
    fields: 'files(id,name,mimeType)',
    pageSize: '1',
    spaces: 'drive',
  });
  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(await parseGoogleError(res, tr('rt.cloudListFailed', { name: 'Google Drive' })));
  }
  const data = (await res.json()) as {
    files?: Array<{ id: string; name: string; mimeType?: string }>;
  };
  return data.files?.[0] ?? null;
}

async function createDriveFolder(
  accessToken: string,
  parentId: string,
  name: string,
): Promise<string> {
  const res = await fetch(`${DRIVE_API_BASE}/files?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      mimeType: FOLDER_MIME,
      parents: [parentId],
    }),
  });
  if (!res.ok) {
    throw new Error(await parseGoogleError(res, tr('rt.cloudMkdirFailed', { name: 'Google Drive', dir: name })));
  }
  const created = (await res.json()) as { id?: string };
  if (!created.id) throw new Error(tr('rt.cloudMkdirFailed', { name: 'Google Drive', dir: name }));
  return created.id;
}

async function resolveFolderId(
  accessToken: string,
  dir: string,
  createIfMissing: boolean,
): Promise<string | null> {
  const segments = normalizeGoogleDriveDir(dir)
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
  let parentId = 'root';
  for (const seg of segments) {
    const existing = await findChildByName(accessToken, parentId, seg, true);
    if (existing) {
      parentId = existing.id;
    } else if (createIfMissing) {
      parentId = await createDriveFolder(accessToken, parentId, seg);
    } else {
      return null;
    }
  }
  return parentId;
}

export async function listGoogleDriveDir(
  profile: StorageProfile,
  dir: string,
): Promise<WebDavEntry[]> {
  const token = await ensureValidGoogleDriveToken(profile);
  const cleanDir = normalizeGoogleDriveDir(dir);
  const folderId = await resolveFolderId(token, cleanDir, false);
  if (!folderId) return [];

  const params = new URLSearchParams({
    q: `'${escapeDriveQueryValue(folderId)}' in parents and trashed = false`,
    fields: 'files(id,name,mimeType,size,modifiedTime)',
    pageSize: '200',
    spaces: 'drive',
    orderBy: 'folder,name',
  });
  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(await parseGoogleError(res, tr('rt.cloudListFailed', { name: 'Google Drive' })));
  }

  const json = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      mimeType?: string;
      size?: string;
      modifiedTime?: string;
    }>;
  };

  const entries: WebDavEntry[] = (json.files ?? []).map((f) => {
    const isDir = f.mimeType === FOLDER_MIME;
    const prefix = cleanDir === '/' ? '' : cleanDir;
    return {
      name: f.name,
      path: `${prefix}/${f.name}`,
      isDir,
      size: isDir || !f.size ? undefined : Number(f.size) || undefined,
      lastModified: f.modifiedTime,
      contentType: isDir ? undefined : f.mimeType,
    };
  });

  return entries.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name, 'zh-CN');
  });
}

export async function ensureGoogleDriveDirWithToken(
  accessToken: string,
  dir: string,
): Promise<string> {
  const id = await resolveFolderId(accessToken, dir, true);
  return id || 'root';
}

export async function ensureGoogleDriveDir(profile: StorageProfile, dir: string): Promise<void> {
  const token = await ensureValidGoogleDriveToken(profile);
  await ensureGoogleDriveDirWithToken(token, dir);
}

export async function uploadToGoogleDriveWithToken(
  accessToken: string,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  contentType = 'application/octet-stream',
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ actualFilename: string; remotePath: string }> {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const cleanDir = normalizeGoogleDriveDir(dir);
  const folderId = await ensureGoogleDriveDirWithToken(accessToken, cleanDir);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const mime = contentType || 'application/octet-stream';
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type: mime });
  const total = blob.size;
  const basePrefix = cleanDir === '/' ? '' : cleanDir;

  onProgress?.(0, total);

  // Initiate Resumable Upload session (handles UTF-8 names cleanly + streams OPFS Blobs in 8 MiB chunks)
  const initRes = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=resumable&fields=id,name`,
    {
      method: 'POST',
      signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mime,
        'X-Upload-Content-Length': String(total),
      },
      body: JSON.stringify({
        name: filename,
        parents: [folderId],
      }),
    },
  );
  if (!initRes.ok) {
    throw new Error(await parseGoogleError(initRes, tr('rt.cloudSessionFailed', { name: 'Google Drive' })));
  }
  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) {
    throw new Error(tr('rt.cloudSessionFailed', { name: 'Google Drive' }));
  }

  if (total === 0) {
    const emptyRes = await fetch(uploadUrl, {
      method: 'PUT',
      signal,
      headers: { 'Content-Type': mime, 'Content-Length': '0' },
    });
    if (!emptyRes.ok) {
      throw new Error(await parseGoogleError(emptyRes, tr('rt.cloudUploadFailed', { name: 'Google Drive' })));
    }
    const meta = (await emptyRes.json().catch(() => ({}))) as { name?: string };
    const actualFilename = meta.name || filename;
    onProgress?.(0, 0);
    return { actualFilename, remotePath: `${basePrefix}/${actualFilename}` };
  }

  let offset = 0;
  let uploadedMeta: { name?: string } | null = null;

  while (offset < total) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const end = Math.min(offset + CHUNK_SIZE, total);
    const chunkBlob = blob.slice(offset, end);
    const putRes = await fetch(uploadUrl, {
      method: 'PUT',
      signal,
      headers: {
        'Content-Type': mime,
        'Content-Range': `bytes ${offset}-${end - 1}/${total}`,
      },
      body: chunkBlob,
    });

    if (putRes.status === 200 || putRes.status === 201) {
      uploadedMeta = (await putRes.json().catch(() => ({}))) as { name?: string };
      onProgress?.(total, total);
      break;
    }
    if (putRes.status !== 308) {
      throw new Error(await parseGoogleError(putRes, tr('rt.cloudChunkFailed', { name: 'Google Drive' })));
    }
    offset = end;
    onProgress?.(offset, total);
  }

  const actualFilename = uploadedMeta?.name || filename;
  return {
    actualFilename,
    remotePath: `${basePrefix}/${actualFilename}`,
  };
}

export async function uploadToGoogleDrive(
  profile: StorageProfile,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  contentType = 'application/octet-stream',
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ actualFilename: string; remotePath: string }> {
  const token = await ensureValidGoogleDriveToken(profile);
  return uploadToGoogleDriveWithToken(token, dir, filename, data, contentType, onProgress, signal);
}

export async function readGoogleDriveFile(
  profile: StorageProfile,
  remotePath: string,
): Promise<{ blob: Blob; contentType: string }> {
  const token = await ensureValidGoogleDriveToken(profile);
  const clean = normalizeGoogleDriveDir(remotePath);
  const slashIdx = clean.lastIndexOf('/');
  const parentDir = slashIdx > 0 ? clean.slice(0, slashIdx) : '/';
  const name = clean.slice(slashIdx + 1);
  if (!name) throw new Error(tr('rt.gdInvalidPath'));

  const folderId = await resolveFolderId(token, parentDir, false);
  if (!folderId) throw new Error(tr('rt.gdFolderNotFound', { dir: parentDir }));
  const file = await findChildByName(token, folderId, name, false);
  if (!file) throw new Error(tr('rt.gdFileNotFound', { name }));

  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(await parseGoogleError(res, tr('rt.cloudReadFailed', { name: 'Google Drive' })));
  }
  const blob = await res.blob();
  return {
    blob,
    contentType: res.headers.get('content-type') || file.mimeType || blob.type || 'application/octet-stream',
  };
}

export const googleDriveProvider: CloudProvider = {
  brand: 'googledrive',
  displayName: 'Google Drive',
  docSlug: 'google-drive',
  defaultDir: '/Savu',
  authMessageType: 'SAVU_GOOGLEDRIVE_AUTH',
  excludedDnrDomains: ['www.googleapis.com', 'oauth2.googleapis.com'],
  theme: {
    bannerBorder: 'border-[#1a73e8]',
    bannerBg: 'bg-[#eef4fe]',
    bannerText: 'text-[#1558b0]',
    btnBg: 'bg-[#1a73e8]',
    btnHover: 'hover:bg-[#1558b0]',
    badgeCls: 'bg-[#eef4fe] text-[#1a73e8]',
  },
  localeKeys: {
    title: 'cloud.gdTitle',
    reauthTitle: 'cloud.gdReauthTitle',
    desc: 'cloud.gdDesc',
    btnConnect: 'cloud.gdBtnConnect',
    btnWait: 'cloud.gdBtnWait',
    dirSet: 'cloud.gdDirSet',
    fail: 'cloud.gdFail',
    viewDocKey: 'storage.viewGuide',
  },
  getHomeUrl: () => 'https://drive.google.com/drive/my-drive',
  getAccountHint: (profile) => profile.googledrive?.accountEmail,
  async connectAndBuildProfile({ clientId, storageId, setAsDefault, existingList }) {
    const reauthTarget = storageId
      ? existingList.find((s) => s.id === storageId)
      : undefined;
    const authConfig = await authenticateGoogleDrive(
      clientId,
      Boolean(storageId),
      reauthTarget?.googledrive?.accessToken,
    );
    const existing =
      reauthTarget ??
      existingList.find(
        (s) =>
          s.kind === 'cloud' &&
          s.brand === 'googledrive' &&
          authConfig.accountEmail &&
          s.googledrive?.accountEmail === authConfig.accountEmail,
      );
    const id = existing?.id || `googledrive_${Date.now()}`;
    const label = authConfig.accountName
      ? `Google Drive (${authConfig.accountName})`
      : authConfig.accountEmail
        ? `Google Drive (${authConfig.accountEmail.split('@')[0]})`
        : 'Google Drive';
    const makeDefault = setAsDefault ?? existing?.isDefault ?? true;
    const profile: StorageProfile = {
      id,
      name: existing?.name || label,
      kind: 'cloud',
      brand: 'googledrive',
      defaultDir: existing?.defaultDir || '/Savu',
      isDefault: makeDefault,
      readOnly: false,
      status: 'ready',
      lastError: undefined,
      googledrive: authConfig,
    };
    return { profile, makeDefault };
  },
  ensureValidToken: ensureValidGoogleDriveToken,
  listDir: listGoogleDriveDir,
  ensureDir: ensureGoogleDriveDir,
  upload: uploadToGoogleDrive,
  uploadWithToken: uploadToGoogleDriveWithToken,
  readFile: readGoogleDriveFile,
};
