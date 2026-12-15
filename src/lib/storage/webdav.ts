import { tr } from '../i18n';
import type { WebDavEntry } from '../types';

export interface WebDavCredentials {
  baseUrl: string;
  username: string;
  password: string;
}

export interface WebDavTestResult {
  ok: boolean;
  writable?: boolean;
  entries?: WebDavEntry[];
  error?: string;
  hint?: string;
  isSuspectedCertError?: boolean;
}

/** UTF-8 safe Basic auth header builder */
function buildBasicAuth(username: string, password: string): string {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `Basic ${btoa(binary)}`;
}

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error(tr('rt.webdavUrlRequired'));
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(tr('rt.webdavProtocolOnly'));
  }
  return trimmed.replace(/\/+$/, '');
}

export function joinWebDavUrl(baseUrl: string, remotePath: string, isDir = false): string {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const segments = remotePath
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => encodeURIComponent(s));
  const suffix = segments.length ? `/${segments.join('/')}` : '';
  return `${cleanBase}${suffix}${isDir ? '/' : ''}`;
}

function diagnoseNetworkError(baseUrl: string, err: unknown): {
  error: string;
  hint?: string;
  isSuspectedCertError?: boolean;
} {
  const msg = err instanceof Error ? err.message : String(err);
  const isHttps = baseUrl.trim().toLowerCase().startsWith('https://');
  if (isHttps && /failed to fetch|networkerror|ssl|cert/i.test(msg)) {
    return {
      error: tr('rt.webdavHttpsError'),
      hint: tr('rt.webdavHttpsHint'),
      isSuspectedCertError: true,
    };
  }
  return {
    error: tr('rt.webdavNetError', { error: msg }),
    hint: tr('rt.webdavNetHint'),
  };
}

/** Lightweight namespace-agnostic XML parser for WebDAV PROPFIND (works in MV3 Service Worker without DOMParser) */
export function parsePropfindXml(
  xmlText: string,
  requestUrl: string,
  baseUrl?: string,
): WebDavEntry[] {
  const entries: WebDavEntry[] = [];
  const reqPath = new URL(requestUrl).pathname.replace(/\/+$/, '');
  let basePath = '';
  if (baseUrl) {
    try {
      basePath = decodeURIComponent(new URL(normalizeBaseUrl(baseUrl)).pathname).replace(/\/+$/, '');
    } catch {
      basePath = '';
    }
  }
  const responseBlocks = xmlText.match(/<(?:\w+:)?response\b[\s\S]*?<\/(?:\w+:)?response>/gi) ?? [];

  for (const block of responseBlocks) {
    const hrefMatch = block.match(/<(?:\w+:)?href\b[^>]*>([\s\S]*?)<\/(?:\w+:)?href>/i);
    if (!hrefMatch) continue;
    const rawHref = hrefMatch[1].trim();
    let decodedPathname = rawHref;
    try {
      decodedPathname = decodeURIComponent(
        rawHref.startsWith('http') ? new URL(rawHref).pathname : rawHref,
      );
    } catch {
      // Keep raw if malformed encoding
    }
    const cleanPath = decodedPathname.replace(/\/+$/, '');
    // Skip the requested directory itself
    let decodedReq = reqPath;
    try {
      decodedReq = decodeURIComponent(reqPath);
    } catch {
      // ignore
    }
    if (cleanPath === decodedReq) continue;

    // Strip baseUrl subpath prefix (e.g. /dav, /remote.php/dav/files/user) so entry.path is relative to baseUrl
    let relativePath = cleanPath;
    if (basePath) {
      if (cleanPath === basePath) continue;
      if (cleanPath.startsWith(`${basePath}/`)) {
        relativePath = cleanPath.slice(basePath.length);
      }
    }

    const isDir = /<(?:\w+:)?collection\b[^>]*\/?>/i.test(block) || rawHref.endsWith('/');
    const lenMatch = block.match(
      /<(?:\w+:)?getcontentlength\b[^>]*>(\d+)<\/(?:\w+:)?getcontentlength>/i,
    );
    const modMatch = block.match(
      /<(?:\w+:)?getlastmodified\b[^>]*>([\s\S]*?)<\/(?:\w+:)?getlastmodified>/i,
    );
    const typeMatch = block.match(
      /<(?:\w+:)?getcontenttype\b[^>]*>([\s\S]*?)<\/(?:\w+:)?getcontenttype>/i,
    );

    const parts = relativePath.split('/').filter(Boolean);
    const name = parts[parts.length - 1] || relativePath;
    entries.push({
      name,
      path: relativePath.startsWith('/') ? relativePath : `/${relativePath}`,
      isDir,
      size: lenMatch ? Number(lenMatch[1]) : undefined,
      lastModified: modMatch ? modMatch[1].trim() : undefined,
      contentType: typeMatch ? typeMatch[1].trim() : undefined,
    });
  }

  return entries.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name, 'zh-CN');
  });
}

function withTimeoutSignal(ms: number): AbortSignal | undefined {
  return typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(ms)
    : undefined;
}

export async function listWebDavDir(
  creds: WebDavCredentials,
  dir: string,
): Promise<WebDavEntry[]> {
  const url = joinWebDavUrl(creds.baseUrl, dir, true);
  const res = await fetch(url, {
    method: 'PROPFIND',
    credentials: 'omit',
    signal: withTimeoutSignal(20_000),
    headers: {
      Authorization: buildBasicAuth(creds.username, creds.password),
      Depth: '1',
      'Content-Type': 'application/xml; charset=utf-8',
    },
    body: `<?xml version="1.0" encoding="utf-8"?><D:propfind xmlns:D="DAV:"><D:prop><D:resourcetype/><D:getcontentlength/><D:getlastmodified/><D:getcontenttype/></D:prop></D:propfind>`,
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error(tr('rt.webdavAuthFailed', { status: res.status }));
  }
  if (!res.ok && res.status !== 207) {
    throw new Error(tr('rt.webdavListFailed', { status: res.status }));
  }
  const xml = await res.text();
  return parsePropfindXml(xml, url, creds.baseUrl);
}

export async function ensureWebDavDir(creds: WebDavCredentials, dir: string): Promise<void> {
  const segments = dir.split('/').map((s) => s.trim()).filter(Boolean);
  let current = '';
  for (const seg of segments) {
    current += `/${seg}`;
    const url = joinWebDavUrl(creds.baseUrl, current, true);
    const res = await fetch(url, {
      method: 'MKCOL',
      credentials: 'omit',
      signal: withTimeoutSignal(15_000),
      headers: {
        Authorization: buildBasicAuth(creds.username, creds.password),
      },
    });
    // 201 Created, 405 Method Not Allowed (already exists), 301/409 if parent exists
    if (!res.ok && res.status !== 405 && res.status !== 301) {
      // Check if it already exists via PROPFIND Depth 0
      const check = await fetch(url, {
        method: 'PROPFIND',
        credentials: 'omit',
        signal: withTimeoutSignal(15_000),
        headers: {
          Authorization: buildBasicAuth(creds.username, creds.password),
          Depth: '0',
        },
      });
      if (!check.ok && check.status !== 207) {
        throw new Error(tr('rt.webdavMkdirFailed', { dir: current, status: res.status }));
      }
    }
  }
}

async function remoteFileExists(creds: WebDavCredentials, fullPath: string): Promise<boolean> {
  const url = joinWebDavUrl(creds.baseUrl, fullPath, false);
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      credentials: 'omit',
      signal: withTimeoutSignal(12_000),
      headers: {
        Authorization: buildBasicAuth(creds.username, creds.password),
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Conflict-safe unique filename resolver: never silently overwrite existing NAS files */
export async function resolveUniqueWebDavFilename(
  creds: WebDavCredentials,
  dir: string,
  filename: string,
): Promise<{ actualFilename: string; remotePath: string }> {
  const dot = filename.lastIndexOf('.');
  const stem = dot > 0 ? filename.slice(0, dot) : filename;
  const ext = dot > 0 ? filename.slice(dot) : '';
  const cleanDir = dir.replace(/\/+$/, '');

  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? filename : `${stem} (${i})${ext}`;
    const remotePath = `${cleanDir}/${candidate}`.replace(/^\/+/, '/');
    const exists = await remoteFileExists(creds, remotePath);
    if (!exists) {
      return { actualFilename: candidate, remotePath };
    }
  }
  const fallback = `${stem}_${Date.now()}${ext}`;
  return {
    actualFilename: fallback,
    remotePath: `${cleanDir}/${fallback}`.replace(/^\/+/, '/'),
  };
}

export async function uploadToWebDav(
  creds: WebDavCredentials,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer,
  contentType = 'application/octet-stream',
  signal?: AbortSignal,
): Promise<{ actualFilename: string; remotePath: string }> {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  await ensureWebDavDir(creds, dir);
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  const { actualFilename, remotePath } = await resolveUniqueWebDavFilename(creds, dir, filename);
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  const url = joinWebDavUrl(creds.baseUrl, remotePath, false);
  const sizeBytes = data instanceof Blob ? data.size : data.byteLength;
  // Scale timeout gracefully for large multi-GB video uploads (min 60s, up to 30min assuming >= 100 KB/s)
  const timeoutMs = Math.max(60_000, Math.min(30 * 60_000, Math.ceil((sizeBytes / 100_000) * 1000)));
  const timeoutSignal = withTimeoutSignal(timeoutMs);
  const reqSignal =
    signal && timeoutSignal && typeof AbortSignal.any === 'function'
      ? AbortSignal.any([timeoutSignal, signal])
      : signal || timeoutSignal;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'PUT',
      credentials: 'omit',
      signal: reqSignal,
      headers: {
        Authorization: buildBasicAuth(creds.username, creds.password),
        'Content-Type': contentType,
      },
      body: data,
    });
  } catch (err) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const isTimeout =
      err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    throw new Error(
      isTimeout
        ? tr('rt.webdavUploadTimeout', { sec: Math.round(timeoutMs / 1000) })
        : tr('rt.webdavUploadNetErr', { error: err instanceof Error ? err.message : String(err) }),
    );
  }
  if (!res.ok) {
    throw new Error(tr('rt.webdavWriteFailed', { status: res.status }));
  }
  return { actualFilename, remotePath };
}

export async function readWebDavFile(
  creds: WebDavCredentials,
  remotePath: string,
): Promise<{ blob: Blob; contentType: string }> {
  const url = joinWebDavUrl(creds.baseUrl, remotePath, false);
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'omit',
    headers: {
      Authorization: buildBasicAuth(creds.username, creds.password),
    },
  });
  if (!res.ok) {
    throw new Error(tr('rt.webdavReadFailed', { status: res.status }));
  }
  const blob = await res.blob();
  return { blob, contentType: res.headers.get('content-type') || blob.type || 'application/octet-stream' };
}

export async function testWebDavConnection(
  creds: WebDavCredentials,
  dir: string,
): Promise<WebDavTestResult> {
  try {
    normalizeBaseUrl(creds.baseUrl);
    const entries = await listWebDavDir(creds, dir || '/');

    // Attempt lightweight write probe & cleanup
    let writable = false;
    const probeName = `.savu_probe_${Date.now()}.txt`;
    const cleanDir = (dir || '/').replace(/\/+$/, '');
    const probePath = `${cleanDir}/${probeName}`.replace(/^\/+/, '/');
    const probeUrl = joinWebDavUrl(creds.baseUrl, probePath, false);

    try {
      const putRes = await fetch(probeUrl, {
        method: 'PUT',
        credentials: 'omit',
        headers: {
          Authorization: buildBasicAuth(creds.username, creds.password),
          'Content-Type': 'text/plain',
        },
        body: 'savu-ok',
      });
      if (putRes.ok) {
        writable = true;
        // Best-effort cleanup
        await fetch(probeUrl, {
          method: 'DELETE',
          credentials: 'omit',
          headers: {
            Authorization: buildBasicAuth(creds.username, creds.password),
          },
        }).catch(() => {});
      }
    } catch {
      writable = false;
    }

    return { ok: true, writable, entries };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('HTTP 401') || msg.includes('HTTP 403')) {
      return { ok: false, error: msg, hint: tr('rt.webdavCredHint') };
    }
    if (msg.includes('HTTP 404')) {
      return { ok: false, error: tr('rt.webdavNotFound'), hint: tr('rt.webdavRootHint') };
    }
    const diag = diagnoseNetworkError(creds.baseUrl, err);
    return { ok: false, ...diag };
  }
}
