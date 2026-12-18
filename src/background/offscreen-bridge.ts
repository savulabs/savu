import { applyConvertExtension, sanitizeFilename } from '../lib/filename';
import { getActiveRuntimeLocale, tr } from '../lib/i18n';
import type { ImageConvertMode, MediaCandidate } from '../lib/types';
import { withTempRefererRules } from './dnr';

export async function arrayBufferToBase64(buf: ArrayBuffer): Promise<string> {
  return uint8ToBase64(new Uint8Array(buf));
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function ensureOffscreenDocument(): Promise<void> {
  const runtimeAny = chrome.runtime as unknown as {
    getContexts?: (filter: { contextTypes: string[] }) => Promise<unknown[]>;
  };
  if (runtimeAny.getContexts) {
    const existing = await runtimeAny.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
    });
    if (existing.length > 0) return;
  }
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: [chrome.offscreen.Reason.BLOBS],
    justification: 'Convert WebP/AVIF images to PNG/JPG and prepare PNG clipboard blobs',
  });
}

export async function convertViaOffscreen(
  buffer: ArrayBuffer,
  sourceMime: string,
  targetMode: Exclude<ImageConvertMode, 'original'>,
): Promise<{ buffer: ArrayBuffer; mime: string }> {
  await ensureOffscreenDocument();
  const base64 = await arrayBufferToBase64(buffer);
  const res = await chrome.runtime.sendMessage({
    type: 'OFFSCREEN_CONVERT_IMAGE',
    locale: getActiveRuntimeLocale(),
    base64,
    sourceMime,
    targetMode,
  });
  if (!res?.ok) {
    throw new Error(res?.error || tr('rt.convertFailed'));
  }
  const bytes = base64ToUint8Array(res.base64);
  return { buffer: bytes.buffer as ArrayBuffer, mime: res.mime };
}

export function downloadViaChrome(
  url: string,
  relativeDir: string,
  filename: string,
  saveAs = false,
  opts?: {
    signal?: AbortSignal;
    onDownloadId?: (downloadId: number) => void;
  },
): Promise<{ downloadId: number; actualPath?: string }> {
  const signal = opts?.signal;
  if (signal?.aborted) {
    return Promise.reject(new DOMException(tr('rt.taskCancelled'), 'AbortError'));
  }

  const cleanDir = relativeDir
    .replace(/\\/g, '/')
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s && s !== '.' && s !== '..')
    .join('/');
  const cleanFile = filename.replace(/^[\\/]+/, '').replace(/[\\/:*?"<>|]/g, '_') || 'download';
  const fullRelative = cleanDir ? `${cleanDir}/${cleanFile}` : cleanFile;

  return new Promise((resolve, reject) => {
    let targetDownloadId: number | undefined;
    let settled = false;
    let pollTimer: ReturnType<typeof setInterval> | undefined;
    const earlyDeltas = new Map<number, { state?: string; error?: string }>();

    const onAbort = () => {
      if (targetDownloadId !== undefined) {
        chrome.downloads.cancel(targetDownloadId, () => {});
      }
      if (settled) return;
      settled = true;
      cleanup();
      reject(new DOMException(tr('rt.taskCancelled'), 'AbortError'));
    };

    const cleanup = () => {
      chrome.downloads.onChanged.removeListener(onChanged);
      chrome.downloads.onErased?.removeListener(onErased);
      signal?.removeEventListener('abort', onAbort);
      if (pollTimer !== undefined) {
        clearInterval(pollTimer);
        pollTimer = undefined;
      }
      earlyDeltas.clear();
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    const finishSuccess = (id: number, knownPath?: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (knownPath) {
        resolve({ downloadId: id, actualPath: knownPath });
        return;
      }
      chrome.downloads.search({ id }, (items) => {
        resolve({ downloadId: id, actualPath: items?.[0]?.filename });
      });
    };

    const finishError = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(message));
    };

    const onErased = (erasedId: number) => {
      if (settled || targetDownloadId === undefined || erasedId !== targetDownloadId) return;
      // Download was removed from Chrome history after creation; settle instead of hanging forever
      finishSuccess(erasedId);
    };

    let missingPolls = 0;
    const checkCurrentState = (id: number) => {
      if (settled) return;
      chrome.downloads.search({ id }, (items) => {
        if (settled) return;
        const item = items?.[0];
        if (!item) {
          missingPolls++;
          if (missingPolls >= 2) {
            finishSuccess(id);
          }
          return;
        }
        missingPolls = 0;
        if (item.state === 'complete') {
          finishSuccess(id, item.filename);
        } else if (item.state === 'interrupted') {
          finishError(item.error || tr('rt.downloadCanceled'));
        }
      });
    };

    const onChanged = (delta: chrome.downloads.DownloadDelta) => {
      if (settled) return;
      const nextState = delta.state?.current;
      if (!nextState) return;
      if (targetDownloadId === undefined) {
        earlyDeltas.set(delta.id, { state: nextState, error: delta.error?.current });
        return;
      }
      if (delta.id !== targetDownloadId) return;
      if (nextState === 'complete') {
        finishSuccess(delta.id);
      } else if (nextState === 'interrupted') {
        finishError(delta.error?.current || tr('rt.downloadCanceled'));
      }
    };

    chrome.downloads.onChanged.addListener(onChanged);
    chrome.downloads.onErased?.addListener(onErased);

    chrome.downloads.download(
      {
        url,
        filename: fullRelative,
        conflictAction: 'uniquify',
        saveAs,
      },
      (downloadId) => {
        if (chrome.runtime.lastError || downloadId === undefined) {
          finishError(chrome.runtime.lastError?.message || tr('rt.downloadStartFailed'));
          return;
        }
        targetDownloadId = downloadId;
        if (settled || signal?.aborted) {
          chrome.downloads.cancel(downloadId, () => {});
          return;
        }
        opts?.onDownloadId?.(downloadId);

        const early = earlyDeltas.get(downloadId);
        earlyDeltas.clear();
        if (early?.state === 'complete') {
          finishSuccess(downloadId);
          return;
        }
        if (early?.state === 'interrupted') {
          finishError(early.error || tr('rt.downloadCanceled'));
          return;
        }

        checkCurrentState(downloadId);
        pollTimer = setInterval(() => checkCurrentState(downloadId), 1000);
      },
    );
  });
}

export async function readResponseBytes(
  response: Response,
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  if (signal?.aborted) throw new DOMException(tr('rt.taskCancelled'), 'AbortError');
  const total = Number(response.headers.get('content-length')) || 0;
  if (!response.body || !onProgress) {
    const buf = await response.arrayBuffer();
    if (signal?.aborted) throw new DOMException(tr('rt.taskCancelled'), 'AbortError');
    onProgress?.(buf.byteLength, total || buf.byteLength);
    return buf;
  }
  const reader = response.body.getReader();
  const onAbort = () => {
    void reader.cancel().catch(() => {});
  };
  signal?.addEventListener('abort', onAbort, { once: true });
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  let lastReport = 0;
  try {
    while (true) {
      if (signal?.aborted) throw new DOMException(tr('rt.taskCancelled'), 'AbortError');
      const { done, value } = await reader.read();
      if (signal?.aborted) throw new DOMException(tr('rt.taskCancelled'), 'AbortError');
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        const now = Date.now();
        if (now - lastReport >= 180) {
          lastReport = now;
          onProgress(loaded, total);
        }
      }
    }
  } finally {
    signal?.removeEventListener('abort', onAbort);
  }
  const merged = new Uint8Array(loaded);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  onProgress(loaded, total || loaded);
  return merged.buffer;
}

export async function fetchAndPrepareBytes(
  candidate: MediaCandidate,
  convertMode: ImageConvertMode,
  pageUrl = '',
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ buffer: ArrayBuffer; mime: string; filename: string; format: string }> {
  if (signal?.aborted) throw new DOMException(tr('rt.taskCancelled'), 'AbortError');
  const shouldConvert =
    candidate.kind === 'image' &&
    convertMode !== 'original' &&
    /^(webp|avif)$/i.test(candidate.format);

  const urls = Array.from(
    new Set([candidate.url, ...(candidate.fallbackUrls ?? [])].filter(Boolean)),
  );
  const { buffer: rawBuffer, mime: rawMime } = await withTempRefererRules(urls, pageUrl, async () => {
    let lastError = tr('rt.fetchFailed');
    for (const url of urls) {
      for (const cred of ['include', 'omit'] as const) {
        if (signal?.aborted) throw new DOMException(tr('rt.taskCancelled'), 'AbortError');
        try {
          const response = await fetch(url, { credentials: cred, signal });
          if (response.ok) {
            const buf = await readResponseBytes(response, onProgress, signal);
            return {
              buffer: buf,
              mime: response.headers.get('content-type') || 'application/octet-stream',
            };
          }
          lastError = tr('rt.fetchHttpFailed', { status: response.status });
          if (response.status !== 401 && response.status !== 403) break;
        } catch (err) {
          if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
            throw err;
          }
          lastError = tr('rt.fetchErrFailed', {
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }
    throw new Error(lastError);
  });

  if (signal?.aborted) throw new DOMException(tr('rt.taskCancelled'), 'AbortError');
  let buffer = rawBuffer;
  let mime = rawMime;

  if (shouldConvert) {
    const converted = await convertViaOffscreen(
      buffer,
      mime,
      convertMode as Exclude<ImageConvertMode, 'original'>,
    );
    buffer = converted.buffer;
    mime = converted.mime;
  }

  const filename = sanitizeFilename(
    applyConvertExtension(candidate.filename, candidate.format, convertMode),
  );
  const format = shouldConvert ? convertMode.toUpperCase() : candidate.format;
  return { buffer, mime, filename, format };
}
