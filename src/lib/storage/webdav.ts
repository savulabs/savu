import { md5Hex } from '../cloud/baidu';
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
  probeStatus?: number;
  entries?: WebDavEntry[];
  error?: string;
  hint?: string;
  isSuspectedCertError?: boolean;
}

const textEncoder = new TextEncoder();

/** UTF-8 safe Basic auth header builder */
function buildBasicAuth(username: string, password: string): string {
  const bytes = textEncoder.encode(`${username}:${password}`);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `Basic ${btoa(binary)}`;
}

async function hashForDigest(text: string, algorithm: string): Promise<string> {
  const bytes = textEncoder.encode(text);
  const norm = algorithm.toUpperCase().replace(/-SESS$/, '');
  if (norm === 'SHA-256' && typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return md5Hex(bytes);
}

/** Parse WWW-Authenticate: Digest key="value", key2=value2 challenge parameters */
export function parseDigestChallenge(header: string): Record<string, string> | null {
  const digestIdx = header.search(/\bDigest\s+/i);
  if (digestIdx < 0) return null;
  const body = header.slice(digestIdx).replace(/^Digest\s+/i, '');
  const params: Record<string, string> = {};
  const re = /([a-zA-Z0-9_-]+)=(?:"([^"\\]*(?:\\.[^"\\]*)*)"|([^\s,]+))/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(body)) !== null) {
    const key = match[1].toLowerCase();
    const val = match[2] !== undefined ? match[2].replace(/\\(.)/g, '$1') : match[3];
    params[key] = val;
  }
  return params.realm && params.nonce ? params : null;
}

/** Build RFC 2617 / RFC 7616 HTTP Digest Authorization header */
export async function buildDigestAuth(
  challenge: Record<string, string>,
  method: string,
  requestUrl: string,
  username: string,
  password: string,
  cnonceOverride?: string,
): Promise<string> {
  const parsed = new URL(requestUrl);
  const uri = `${parsed.pathname}${parsed.search}`;
  const realm = challenge.realm || '';
  const nonce = challenge.nonce || '';
  const algorithm = (challenge.algorithm || 'MD5').toUpperCase();
  const qopTokens = (challenge.qop || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const qop = qopTokens.includes('auth') ? 'auth' : qopTokens[0] || '';
  const nc = '00000001';
  const cnonce =
    cnonceOverride ||
    Array.from(
      typeof crypto !== 'undefined' && crypto.getRandomValues
        ? crypto.getRandomValues(new Uint8Array(8))
        : [1, 2, 3, 4, 5, 6, 7, 8],
    )
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

  let ha1 = await hashForDigest(`${username}:${realm}:${password}`, algorithm);
  if (algorithm.endsWith('-SESS')) {
    ha1 = await hashForDigest(`${ha1}:${nonce}:${cnonce}`, algorithm);
  }
  const ha2 = await hashForDigest(`${method.toUpperCase()}:${uri}`, algorithm);
  const response = qop
    ? await hashForDigest(`${ha1}:${nonce}:${nc}:${cnonce}:${qop}:${ha2}`, algorithm)
    : await hashForDigest(`${ha1}:${nonce}:${ha2}`, algorithm);

  const escapeQuote = (v: string) => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const parts = [
    `username="${escapeQuote(username)}"`,
    `realm="${escapeQuote(realm)}"`,
    `nonce="${escapeQuote(nonce)}"`,
    `uri="${escapeQuote(uri)}"`,
    `response="${response}"`,
  ];
  if (challenge.algorithm) parts.push(`algorithm=${algorithm}`);
  if (challenge.opaque) parts.push(`opaque="${escapeQuote(challenge.opaque)}"`);
  if (qop) {
    parts.push(`qop=${qop}`);
    parts.push(`nc=${nc}`);
    parts.push(`cnonce="${cnonce}"`);
  }
  return `Digest ${parts.join(', ')}`;
}

function extractUrlCredentials(raw: string): { username?: string; password?: string } {
  try {
    const trimmed = raw.trim();
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
    const parsed = new URL(withScheme);
    if (parsed.username || parsed.password) {
      return {
        username: decodeURIComponent(parsed.username),
        password: decodeURIComponent(parsed.password),
      };
    }
  } catch {
    // handled by normalizeBaseUrl
  }
  return {};
}

function resolveEffectiveCreds(creds: WebDavCredentials): WebDavCredentials {
  const embedded = extractUrlCredentials(creds.baseUrl);
  return {
    baseUrl: normalizeBaseUrl(creds.baseUrl),
    username: creds.username || embedded.username || '',
    password: creds.password || embedded.password || '',
  };
}

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error(tr('rt.webdavUrlRequired'));
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  const candidate = hasScheme ? trimmed : `http://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(tr('rt.webdavUrlInvalid'));
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(tr('rt.webdavProtocolOnly'));
  }
  if (!parsed.hostname) {
    throw new Error(tr('rt.webdavUrlInvalid'));
  }
  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  return `${parsed.origin}${cleanPath}`;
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

function withTimeoutSignal(ms: number): AbortSignal | undefined {
  return typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(ms)
    : undefined;
}

function combineSignals(timeoutMs: number, externalSignal?: AbortSignal): AbortSignal | undefined {
  const timeoutSignal = withTimeoutSignal(timeoutMs);
  if (externalSignal && timeoutSignal && typeof AbortSignal.any === 'function') {
    return AbortSignal.any([timeoutSignal, externalSignal]);
  }
  return externalSignal || timeoutSignal;
}

/**
 * Unified WebDAV fetch with guaranteed timeout and automatic RFC 2617 Digest Auth fallback.
 * Sends Basic auth first (1 RTT for most NAS servers), and transparently retries with Digest
 * when the server responds 401 with `WWW-Authenticate: Digest ...`.
 */
async function webdavFetch(
  creds: WebDavCredentials,
  url: string,
  init: {
    method: string;
    headers?: Record<string, string>;
    body?: BodyInit | null;
    timeoutMs?: number;
    signal?: AbortSignal;
  },
): Promise<Response> {
  const effective = resolveEffectiveCreds(creds);
  const timeoutMs = init.timeoutMs ?? 15_000;
  const baseHeaders: Record<string, string> = {
    ...(init.headers || {}),
  };

  if (effective.username || effective.password) {
    baseHeaders.Authorization = buildBasicAuth(effective.username, effective.password);
  }

  const firstRes = await fetch(url, {
    method: init.method,
    credentials: 'omit',
    signal: combineSignals(timeoutMs, init.signal),
    headers: baseHeaders,
    body: init.body,
  });

  if (firstRes.status === 401 && (effective.username || effective.password)) {
    const wwwAuth = firstRes.headers.get('www-authenticate') || '';
    const challenge = parseDigestChallenge(wwwAuth);
    if (challenge) {
      const digestHeader = await buildDigestAuth(
        challenge,
        init.method,
        url,
        effective.username,
        effective.password,
      );
      return fetch(url, {
        method: init.method,
        credentials: 'omit',
        signal: combineSignals(timeoutMs, init.signal),
        headers: {
          ...baseHeaders,
          Authorization: digestHeader,
        },
        body: init.body,
      });
    }
  }

  return firstRes;
}

function isTimeoutError(err: unknown): boolean {
  if (err instanceof Error) {
    return (
      err.name === 'TimeoutError' ||
      err.name === 'AbortError' ||
      /timed?\s*out|aborted/i.test(err.message)
    );
  }
  return false;
}

function diagnoseNetworkError(baseUrl: string, err: unknown): {
  error: string;
  hint?: string;
  isSuspectedCertError?: boolean;
} {
  if (isTimeoutError(err)) {
    return {
      error: tr('rt.webdavTimeoutError'),
      hint: tr('rt.webdavTimeoutHint'),
    };
  }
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

function isLikelyHtmlOrNonDav(contentType: string, bodyText: string, status: number): boolean {
  if (status === 207) return false;
  if (/text\/html|application\/xhtml/i.test(contentType)) return true;
  const trimmed = bodyText.trimStart();
  if (/^<!doctype\s+html\b|^<html\b/i.test(trimmed)) return true;
  // A non-207 2xx response must still look like WebDAV XML multistatus/response
  return !/<(?:\w+:)?(multistatus|response)\b/i.test(bodyText);
}

export async function listWebDavDir(
  creds: WebDavCredentials,
  dir: string,
): Promise<WebDavEntry[]> {
  const effective = resolveEffectiveCreds(creds);
  const url = joinWebDavUrl(effective.baseUrl, dir, true);
  let res: Response;
  try {
    res = await webdavFetch(effective, url, {
      method: 'PROPFIND',
      timeoutMs: 15_000,
      headers: {
        Depth: '1',
        'Content-Type': 'application/xml; charset=utf-8',
      },
      body: `<?xml version="1.0" encoding="utf-8"?><D:propfind xmlns:D="DAV:"><D:prop><D:resourcetype/><D:getcontentlength/><D:getlastmodified/><D:getcontenttype/></D:prop></D:propfind>`,
    });
  } catch (err) {
    const diag = diagnoseNetworkError(effective.baseUrl, err);
    throw new Error(diag.hint ? `${diag.error} ${diag.hint}` : diag.error);
  }

  if (res.status === 401 || res.status === 403) {
    throw new Error(tr('rt.webdavAuthFailed', { status: res.status }));
  }
  if (res.status === 404) {
    throw new Error(tr('rt.webdavNotFound'));
  }
  if (res.status === 405) {
    throw new Error(tr('rt.webdavNotSupported'));
  }
  if (!res.ok && res.status !== 207) {
    throw new Error(tr('rt.webdavListFailed', { status: res.status }));
  }

  const xml = await res.text();
  const contentType = res.headers.get('content-type') || '';
  if (isLikelyHtmlOrNonDav(contentType, xml, res.status)) {
    throw new Error(tr('rt.webdavHtmlResponse'));
  }

  return parsePropfindXml(xml, url, effective.baseUrl);
}

export async function ensureWebDavDir(creds: WebDavCredentials, dir: string): Promise<void> {
  const effective = resolveEffectiveCreds(creds);
  const segments = dir.split('/').map((s) => s.trim()).filter(Boolean);
  let current = '';
  for (let idx = 0; idx < segments.length; idx++) {
    const seg = segments[idx];
    current += `/${seg}`;
    const url = joinWebDavUrl(effective.baseUrl, current, true);
    const res = await webdavFetch(effective, url, {
      method: 'MKCOL',
      timeoutMs: 12_000,
    });
    // 201 Created, 405 Method Not Allowed (already exists), 301 if already exists
    if (!res.ok && res.status !== 405 && res.status !== 301) {
      // Check if it already exists via PROPFIND Depth 0
      const check = await webdavFetch(effective, url, {
        method: 'PROPFIND',
        timeoutMs: 12_000,
        headers: { Depth: '0' },
      });
      if (!check.ok && check.status !== 207) {
        if (idx === 0 && (res.status === 403 || res.status === 405 || res.status === 409)) {
          throw new Error(tr('rt.webdavMkdirRootHint', { dir: current, status: res.status }));
        }
        throw new Error(tr('rt.webdavMkdirFailed', { dir: current, status: res.status }));
      }
    }
  }
}

async function remoteFileExists(creds: WebDavCredentials, fullPath: string): Promise<boolean> {
  const url = joinWebDavUrl(creds.baseUrl, fullPath, false);
  try {
    const res = await webdavFetch(creds, url, {
      method: 'HEAD',
      timeoutMs: 10_000,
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
  const effective = resolveEffectiveCreds(creds);
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  await ensureWebDavDir(effective, dir);
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  const { actualFilename, remotePath } = await resolveUniqueWebDavFilename(effective, dir, filename);
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  const url = joinWebDavUrl(effective.baseUrl, remotePath, false);
  const sizeBytes = data instanceof Blob ? data.size : data.byteLength;
  // Scale timeout gracefully for large multi-GB video uploads (min 60s, up to 30min assuming >= 100 KB/s)
  const timeoutMs = Math.max(60_000, Math.min(30 * 60_000, Math.ceil((sizeBytes / 100_000) * 1000)));
  let res: Response;
  try {
    res = await webdavFetch(effective, url, {
      method: 'PUT',
      timeoutMs,
      signal,
      headers: {
        'Content-Type': contentType,
      },
      body: data,
    });
  } catch (err) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    throw new Error(
      isTimeoutError(err)
        ? tr('rt.webdavUploadTimeout', { sec: Math.round(timeoutMs / 1000) })
        : tr('rt.webdavUploadNetErr', { error: err instanceof Error ? err.message : String(err) }),
    );
  }
  if (!res.ok) {
    const cleanDir = dir.replace(/\/+$/, '');
    if (res.status === 405) {
      throw new Error(
        !cleanDir
          ? tr('rt.webdavRootWriteBlocked')
          : tr('rt.webdavWriteMethodNotAllowed'),
      );
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error(tr('rt.webdavWritePermissionDenied', { status: res.status }));
    }
    if (res.status === 409) {
      throw new Error(tr('rt.webdavParentMissing'));
    }
    if (res.status === 507) {
      throw new Error(tr('rt.webdavStorageFull'));
    }
    throw new Error(tr('rt.webdavWriteFailed', { status: res.status }));
  }
  return { actualFilename, remotePath };
}

export async function readWebDavFile(
  creds: WebDavCredentials,
  remotePath: string,
): Promise<{ blob: Blob; contentType: string }> {
  const effective = resolveEffectiveCreds(creds);
  const url = joinWebDavUrl(effective.baseUrl, remotePath, false);
  const res = await webdavFetch(effective, url, {
    method: 'GET',
    timeoutMs: 60_000,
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
  let effective: WebDavCredentials;
  try {
    effective = resolveEffectiveCreds(creds);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  try {
    const entries = await listWebDavDir(effective, dir || '/');

    // Attempt lightweight write probe & cleanup (strict timeouts so test never hangs)
    let writable = false;
    let probeStatus: number | undefined;
    const probeName = `.savu_probe_${Date.now()}.txt`;
    const cleanDir = (dir || '/').replace(/\/+$/, '');
    const probePath = `${cleanDir}/${probeName}`.replace(/^\/+/, '/');
    const probeUrl = joinWebDavUrl(effective.baseUrl, probePath, false);

    try {
      const putRes = await webdavFetch(effective, probeUrl, {
        method: 'PUT',
        timeoutMs: 10_000,
        headers: {
          'Content-Type': 'text/plain',
        },
        body: 'savu-ok',
      });
      probeStatus = putRes.status;
      if (putRes.ok) {
        writable = true;
        // Best-effort cleanup with strict timeout
        await webdavFetch(effective, probeUrl, {
          method: 'DELETE',
          timeoutMs: 8_000,
        }).catch(() => {});
      }
    } catch {
      writable = false;
    }

    return { ok: true, writable, probeStatus, entries };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('HTTP 401') || msg.includes('HTTP 403')) {
      return { ok: false, error: msg, hint: tr('rt.webdavCredHint') };
    }
    if (msg.includes('HTTP 404')) {
      return { ok: false, error: tr('rt.webdavNotFound'), hint: tr('rt.webdavRootHint') };
    }
    if (msg === tr('rt.webdavHtmlResponse') || msg === tr('rt.webdavNotSupported')) {
      return { ok: false, error: msg, hint: tr('rt.webdavPortPathHint') };
    }
    // Preserve already-diagnosed friendly messages from listWebDavDir
    if (msg.startsWith(tr('rt.webdavTimeoutError'))) {
      return { ok: false, error: tr('rt.webdavTimeoutError'), hint: tr('rt.webdavTimeoutHint') };
    }
    if (msg.startsWith(tr('rt.webdavHttpsError'))) {
      return {
        ok: false,
        error: tr('rt.webdavHttpsError'),
        hint: tr('rt.webdavHttpsHint'),
        isSuspectedCertError: true,
      };
    }
    const diag = diagnoseNetworkError(effective.baseUrl, err);
    return { ok: false, ...diag };
  }
}
