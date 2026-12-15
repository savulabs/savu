import { getCloudProvider, type SupportedCloudBrand } from '../../lib/cloud/registry';
import { formatBytes } from '../../lib/filename';
import { setActiveRuntimeLocale, tr } from '../../lib/i18n';
import { remuxDashToMp4 } from '../../lib/media/dash-remuxer';
import { remuxHlsStream, sweepStaleOpfsTempFiles } from '../../lib/media/hls-remuxer';
import { uploadToWebDav, type WebDavCredentials } from '../../lib/storage/webdav';
import type { ImageConvertMode, SaveProgressStage } from '../../lib/types';

function getCloudBrandLabel(brand?: SupportedCloudBrand): string {
  return getCloudProvider(brand ?? 'onedrive')?.displayName ?? 'OneDrive';
}

function uploadToCloudWithToken(
  brand: SupportedCloudBrand | undefined,
  accessToken: string,
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  mime: string,
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
) {
  const provider = getCloudProvider(brand ?? 'onedrive') ?? getCloudProvider('onedrive')!;
  return provider.uploadWithToken(accessToken, dir, filename, data, mime, onProgress, signal);
}

// Sweep any leftover OPFS temp files from interrupted multi-GB downloads
sweepStaleOpfsTempFiles();

const blobCleanupMap = new Map<string, () => Promise<void>>();
const offscreenTaskAborts = new Map<string, AbortController>();

function isAbortErr(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof DOMException && err.name === 'AbortError') return true;
  if (err instanceof Error && (err.name === 'AbortError' || err.message.includes('SAVU_TASK_CANCELLED'))) {
    return true;
  }
  return false;
}

async function runWithOffscreenAbort<T>(
  recordId: string | undefined,
  fn: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const ac = new AbortController();
  if (recordId) {
    offscreenTaskAborts.set(recordId, ac);
  }
  try {
    return await fn(ac.signal);
  } finally {
    if (recordId && offscreenTaskAborts.get(recordId) === ac) {
      offscreenTaskAborts.delete(recordId);
    }
  }
}

interface OffscreenConvertRequest {
  type: 'OFFSCREEN_CONVERT_IMAGE';
  base64: string;
  sourceMime: string;
  targetMode: Exclude<ImageConvertMode, 'original'>;
}

interface OffscreenRemuxDashRequest {
  type: 'OFFSCREEN_REMUX_DASH';
  recordId?: string;
  videoUrl: string;
  videoFallbackUrls?: string[];
  audioUrl?: string;
  audioFallbackUrls?: string[];
  targetKind: 'local' | 'webdav' | 'cloud';
  webdavCreds?: WebDavCredentials;
  cloudBrand?: SupportedCloudBrand;
  cloudAccessToken?: string;
  onedriveAccessToken?: string;
  dir?: string;
  filename: string;
}

interface OffscreenRemuxHlsRequest {
  type: 'OFFSCREEN_REMUX_HLS';
  recordId?: string;
  url: string;
  targetKind: 'local' | 'webdav' | 'cloud';
  webdavCreds?: WebDavCredentials;
  cloudBrand?: SupportedCloudBrand;
  cloudAccessToken?: string;
  onedriveAccessToken?: string;
  dir?: string;
  /** Filename stem without extension; actual `.mp4` or `.mp3` extension is appended automatically */
  filenameStem: string;
  /** Co-download separate HLS subtitle tracks into a dedicated subfolder */
  downloadSubtitles?: boolean;
}

interface OffscreenStitchScreenshotRequest {
  type: 'OFFSCREEN_STITCH_SCREENSHOT';
  tiles: Array<{ dataUrl: string; y: number }>;
  totalHeight: number;
  viewportWidth: number;
  viewportHeight: number;
}

interface OffscreenRevokeUrlRequest {
  type: 'OFFSCREEN_REVOKE_BLOB_URL';
  blobUrl: string;
}

interface OffscreenFetchToBlobRequest {
  type: 'OFFSCREEN_FETCH_TO_BLOB_URL';
  recordId?: string;
  urls: string[];
  filename: string;
  mimeHint?: string;
  trackProgress?: boolean;
}

function base64ToBlob(base64: string, mime: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function convertImage(req: OffscreenConvertRequest) {
  const inputBlob = base64ToBlob(req.base64, req.sourceMime);
  const bitmap = await createImageBitmap(inputBlob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error(tr('rt.canvasInitFailed'));

  const outMime = req.targetMode === 'png' ? 'image/png' : 'image/jpeg';
  if (req.targetMode === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, bitmap.width, bitmap.height);
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const outBlob = await canvas.convertToBlob({
    type: outMime,
    quality: req.targetMode === 'jpeg' ? 0.92 : undefined,
  });

  return {
    ok: true,
    mime: outMime,
    size: outBlob.size,
    base64: await blobToBase64(outBlob),
  };
}

async function readResponseWithProgress(
  res: Response,
  onChunk: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body) {
    const buf = await res.arrayBuffer();
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    onChunk(buf.byteLength, total || buf.byteLength);
    return buf;
  }
  const reader = res.body.getReader();
  const onAbort = () => {
    void reader.cancel().catch(() => {});
  };
  signal?.addEventListener('abort', onAbort, { once: true });
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  try {
    while (true) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const { done, value } = await reader.read();
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        onChunk(loaded, total);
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
  onChunk(loaded, total || loaded);
  return merged.buffer;
}

async function fetchStreamBytes(
  urls: string[],
  label: string,
  onProgress: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  let lastError = tr('rt.fetchFailed');
  const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));
  for (const url of uniqueUrls) {
    for (const cred of ['omit', 'include'] as const) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      try {
        const res = await fetch(url, { credentials: cred, signal });
        if (res.ok) {
          return await readResponseWithProgress(res, onProgress, signal);
        }
        lastError = tr('rt.fetchHttpFailed', { status: res.status });
        if (res.status !== 401 && res.status !== 403) {
          break; // Don't retry same URL with different credentials on 404/5xx
        }
      } catch (err) {
        if (signal?.aborted || isAbortErr(err)) throw err;
        lastError = tr('rt.fetchErrFailed', { error: err instanceof Error ? err.message : String(err) });
      }
    }
  }
  throw new Error(lastError);
}

function createProgressEmitter(recordId?: string, filename = '', signal?: AbortSignal) {
  let lastEmit = 0;
  return (
    stage: SaveProgressStage,
    stageLabel: string,
    percent: number,
    loadedBytes?: number,
    totalBytes?: number,
    force = false,
  ) => {
    if (!recordId || signal?.aborted) return;
    const now = Date.now();
    if (!force && now - lastEmit < 180) return;
    lastEmit = now;
    chrome.runtime
      .sendMessage({
        type: 'OFFSCREEN_PROGRESS',
        payload: {
          recordId,
          filename,
          stage,
          stageLabel,
          percent: Math.max(0, Math.min(100, Math.round(percent))),
          loadedBytes,
          totalBytes,
          updatedAt: now,
        },
      })
      .catch(() => {});
  };
}

async function handleRemuxDash(req: OffscreenRemuxDashRequest, signal: AbortSignal) {
  const emit = createProgressEmitter(req.recordId, req.filename, signal);
  const progressState = {
    vLoaded: 0,
    vTotal: 0,
    aLoaded: 0,
    aTotal: 0,
  };

  const reportDownload = () => {
    const loaded = progressState.vLoaded + progressState.aLoaded;
    const total = progressState.vTotal + progressState.aTotal;
    const downloadWeight = req.targetKind === 'local' ? 82 : 68;
    const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
    const pct = total > 0 ? ratio * downloadWeight : Math.min(downloadWeight - 5, 10 + loaded / 1_500_000);
    const sizeText =
      total > 0 ? `${formatBytes(loaded)} / ${formatBytes(total)}` : formatBytes(loaded);
    emit(
      'downloading',
      total > 0 ? tr('rt.fetchingAvPct', { pct: Math.round(ratio * 100), size: sizeText }) : tr('rt.fetchingAvSize', { size: sizeText }),
      pct,
      loaded,
      total || undefined,
    );
  };

  emit('downloading', tr('rt.connectingStream'), 2, 0, undefined, true);

  const videoCandidates = [req.videoUrl, ...(req.videoFallbackUrls ?? [])];
  const audioCandidates = req.audioUrl ? [req.audioUrl, ...(req.audioFallbackUrls ?? [])] : [];

  const [videoBuffer, audioBuffer] = await Promise.all([
    fetchStreamBytes(
      videoCandidates,
      'video',
      (l, t) => {
        progressState.vLoaded = l;
        progressState.vTotal = t;
        reportDownload();
      },
      signal,
    ),
    audioCandidates.length > 0
      ? fetchStreamBytes(
          audioCandidates,
          'audio',
          (l, t) => {
            progressState.aLoaded = l;
            progressState.aTotal = t;
            reportDownload();
          },
          signal,
        )
      : Promise.resolve(undefined),
  ]);

  if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
  const muxPct = req.targetKind === 'local' ? 86 : 72;
  emit('muxing', tr('rt.muxingMp4'), muxPct, undefined, undefined, true);
  const mp4Buffer = await remuxDashToMp4(videoBuffer, audioBuffer);
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

  if (req.targetKind === 'webdav') {
    if (!req.webdavCreds) {
      throw new Error(tr('rt.missingWebdavCreds'));
    }
    emit(
      'uploading',
      tr('rt.uploadingTo', { name: 'NAS', size: formatBytes(mp4Buffer.byteLength) }),
      80,
      0,
      mp4Buffer.byteLength,
      true,
    );
    const { actualFilename, remotePath } = await uploadToWebDav(
      req.webdavCreds,
      req.dir || '/',
      req.filename,
      mp4Buffer,
      'video/mp4',
      signal,
    );
    emit('uploading', tr('rt.uploadComplete'), 99, mp4Buffer.byteLength, mp4Buffer.byteLength, true);
    return {
      ok: true,
      actualFilename,
      remotePath,
      size: mp4Buffer.byteLength,
    };
  }

  if (req.targetKind === 'cloud') {
    const token = req.cloudAccessToken || req.onedriveAccessToken;
    const brandLabel = getCloudBrandLabel(req.cloudBrand);
    if (!token) {
      throw new Error(tr('rt.missingCloudToken', { name: brandLabel }));
    }
    emit(
      'uploading',
      tr('rt.uploadingTo', { name: brandLabel, size: formatBytes(mp4Buffer.byteLength) }),
      75,
      0,
      mp4Buffer.byteLength,
      true,
    );
    const { actualFilename, remotePath } = await uploadToCloudWithToken(
      req.cloudBrand,
      token,
      req.dir || '/',
      req.filename,
      mp4Buffer,
      'video/mp4',
      (loaded, total) => {
        const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
        emit(
          'uploading',
          tr('rt.uploadingPct', { name: brandLabel, pct: Math.round(ratio * 100), loaded: formatBytes(loaded), total: formatBytes(total) }),
          75 + ratio * 24,
          loaded,
          total,
        );
      },
      signal,
    );
    return {
      ok: true,
      actualFilename,
      remotePath,
      size: mp4Buffer.byteLength,
    };
  }

  emit('uploading', tr('rt.writingLocal'), 95, mp4Buffer.byteLength, mp4Buffer.byteLength, true);
  // Local download: return zero-copy Blob URL for chrome.downloads
  const blobUrl = URL.createObjectURL(new Blob([mp4Buffer], { type: 'video/mp4' }));
  return {
    ok: true,
    blobUrl,
    size: mp4Buffer.byteLength,
  };
}

async function stitchFullPageScreenshot(req: OffscreenStitchScreenshotRequest) {
  if (!req.tiles.length) throw new Error(tr('rt.noShotTiles'));
  const firstResp = await fetch(req.tiles[0].dataUrl);
  const firstBitmap = await createImageBitmap(await firstResp.blob());
  const scaleX = firstBitmap.width / Math.max(1, req.viewportWidth);
  const scaleY = firstBitmap.height / Math.max(1, req.viewportHeight);
  const outW = firstBitmap.width;
  const maxCanvasHeight = 16384;
  const outH = Math.min(maxCanvasHeight, Math.max(firstBitmap.height, Math.round(req.totalHeight * scaleY)));

  const canvas = new OffscreenCanvas(outW, outH);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    firstBitmap.close();
    throw new Error(tr('rt.canvasInitFailed'));
  }

  ctx.drawImage(firstBitmap, 0, Math.round(req.tiles[0].y * scaleY));
  firstBitmap.close();

  for (let i = 1; i < req.tiles.length; i++) {
    const tile = req.tiles[i];
    const destY = Math.round(tile.y * scaleY);
    if (destY >= outH) break;
    const resp = await fetch(tile.dataUrl);
    const bmp = await createImageBitmap(await resp.blob());
    const drawH = Math.min(bmp.height, outH - destY);
    ctx.drawImage(bmp, 0, 0, bmp.width, drawH, 0, destY, Math.round(req.viewportWidth * scaleX), drawH);
    bmp.close();
  }

  const outBlob = await canvas.convertToBlob({ type: 'image/png' });
  return {
    ok: true,
    dataUrl: `data:image/png;base64,${await blobToBase64(outBlob)}`,
    width: outW,
    height: outH,
    size: outBlob.size,
  };
}

function joinSubdirPath(baseDir: string | undefined, subfolder: string, targetKind: 'local' | 'webdav' | 'cloud'): string {
  const cleanSub = subfolder.replace(/^\/+|\/+$/g, '');
  if (!cleanSub) return baseDir || (targetKind === 'local' ? '' : '/');
  if (targetKind === 'local') {
    const cleanBase = (baseDir || '').replace(/^\/+|\/+$/g, '');
    return cleanBase ? `${cleanBase}/${cleanSub}` : cleanSub;
  }
  const cleanBase = (baseDir || '/').replace(/\/+$/, '');
  return `${cleanBase}/${cleanSub}`.replace(/^\/+/, '/');
}

async function deliverOutputBlob(
  outBlob: Blob,
  mime: string,
  req: {
    targetKind: 'local' | 'webdav' | 'cloud';
    webdavCreds?: WebDavCredentials;
    cloudBrand?: SupportedCloudBrand;
    cloudAccessToken?: string;
    onedriveAccessToken?: string;
    dir?: string;
    filename: string;
  },
  emit: ReturnType<typeof createProgressEmitter>,
  onKeepCleanup?: (blobUrl: string) => void,
  signal?: AbortSignal,
) {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  if (req.targetKind === 'webdav') {
    if (!req.webdavCreds) {
      throw new Error(tr('rt.missingWebdavCreds'));
    }
    emit(
      'uploading',
      tr('rt.uploadingTo', { name: 'NAS', size: formatBytes(outBlob.size) }),
      82,
      0,
      outBlob.size,
      true,
    );
    const { actualFilename, remotePath } = await uploadToWebDav(
      req.webdavCreds,
      req.dir || '/',
      req.filename,
      outBlob,
      mime,
      signal,
    );
    emit('uploading', tr('rt.uploadComplete'), 99, outBlob.size, outBlob.size, true);
    return {
      ok: true,
      actualFilename,
      remotePath,
      size: outBlob.size,
    };
  }

  if (req.targetKind === 'cloud') {
    const token = req.cloudAccessToken || req.onedriveAccessToken;
    const brandLabel = getCloudBrandLabel(req.cloudBrand);
    if (!token) {
      throw new Error(tr('rt.missingCloudToken', { name: brandLabel }));
    }
    emit(
      'uploading',
      tr('rt.uploadingTo', { name: brandLabel, size: formatBytes(outBlob.size) }),
      78,
      0,
      outBlob.size,
      true,
    );
    const { actualFilename, remotePath } = await uploadToCloudWithToken(
      req.cloudBrand,
      token,
      req.dir || '/',
      req.filename,
      outBlob,
      mime,
      (loaded, total) => {
        const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
        emit(
          'uploading',
          tr('rt.uploadingPct', { name: brandLabel, pct: Math.round(ratio * 100), loaded: formatBytes(loaded), total: formatBytes(total) }),
          78 + ratio * 21,
          loaded,
          total,
        );
      },
      signal,
    );
    return {
      ok: true,
      actualFilename,
      remotePath,
      size: outBlob.size,
    };
  }

  emit('uploading', tr('rt.writingLocal'), 96, outBlob.size, outBlob.size, true);
  const blobUrl = URL.createObjectURL(outBlob);
  onKeepCleanup?.(blobUrl);
  return {
    ok: true,
    blobUrl,
    size: outBlob.size,
  };
}

async function handleRemuxHls(req: OffscreenRemuxHlsRequest, signal: AbortSignal) {
  const emit = createProgressEmitter(req.recordId, `${req.filenameStem}.mp4`, signal);
  const workWeight = req.targetKind === 'local' ? 92 : 76;

  emit('downloading', tr('rt.parsingM3u8'), 3, 0, undefined, true);
  const res = await remuxHlsStream(req.url, {
    downloadSubtitles: Boolean(req.downloadSubtitles),
    signal,
    onProgress: ({ progress, bytesLoaded, detectedKind }) => {
      const pct = Math.max(4, Math.min(workWeight, Math.round(progress * workWeight)));
      const targetFmt = detectedKind === 'audio' ? 'MP3' : 'MP4';
      const label = tr('rt.mergingM3u8', { fmt: targetFmt, pct: Math.round(progress * 100), size: bytesLoaded > 0 ? ` · ${formatBytes(bytesLoaded)}` : '' });
      emit(progress > 0.02 ? 'muxing' : 'downloading', label, pct, bytesLoaded || undefined);
    },
  });

  const hasSubtitles = res.subtitles.length > 0;
  // When separate subtitles are co-downloaded, group video + subtitles cleanly inside a dedicated subfolder
  const effectiveDir = hasSubtitles
    ? joinSubdirPath(req.dir, req.filenameStem, req.targetKind)
    : req.dir;
  const finalFilename = `${req.filenameStem}.${res.ext}`;
  const finalEmit = createProgressEmitter(req.recordId, finalFilename, signal);

  let cleanupTransferredToBlobUrl = false;
  try {
    const delivered = await deliverOutputBlob(
      res.blob,
      res.mime,
      {
        targetKind: req.targetKind,
        webdavCreds: req.webdavCreds,
        cloudBrand: req.cloudBrand,
        cloudAccessToken: req.cloudAccessToken || req.onedriveAccessToken,
        dir: effectiveDir,
        filename: finalFilename,
      },
      finalEmit,
      (blobUrl) => {
        cleanupTransferredToBlobUrl = true;
        blobCleanupMap.set(blobUrl, res.cleanup);
      },
      signal,
    );

    const localSubtitles: Array<{ filename: string; dataUrl: string }> = [];
    let savedSubtitleCount = 0;
    const cloudToken = req.cloudAccessToken || req.onedriveAccessToken;

    if (hasSubtitles && !signal.aborted) {
      const encoder = new TextEncoder();
      for (const sub of res.subtitles) {
        if (signal.aborted) break;
        const subFilename = `${req.filenameStem}.${sub.langTag}.${sub.ext}`;
        const subBytes = encoder.encode(sub.content);
        const subBlob = new Blob([subBytes], { type: sub.mime });

        if (req.targetKind === 'local') {
          const base64 = await blobToBase64(subBlob);
          localSubtitles.push({
            filename: subFilename,
            dataUrl: `data:${sub.mime};base64,${base64}`,
          });
          savedSubtitleCount++;
        } else if (req.targetKind === 'webdav' && req.webdavCreds) {
          try {
            await uploadToWebDav(
              req.webdavCreds,
              effectiveDir || '/',
              subFilename,
              subBlob,
              sub.mime,
              signal,
            );
            savedSubtitleCount++;
          } catch {
            // Do not fail video save if a subtitle file upload fails
          }
        } else if (req.targetKind === 'cloud' && cloudToken) {
          try {
            await uploadToCloudWithToken(
              req.cloudBrand,
              cloudToken,
              effectiveDir || '/',
              subFilename,
              subBlob,
              sub.mime,
              undefined,
              signal,
            );
            savedSubtitleCount++;
          } catch {
            // Do not fail video save if a subtitle file upload fails
          }
        }
      }
    }

    return {
      ...delivered,
      resolvedFilename: delivered.actualFilename || finalFilename,
      resolvedDir: effectiveDir,
      format: res.format,
      kind: res.kind,
      subtitleCount: savedSubtitleCount,
      localSubtitles,
    };
  } finally {
    if (!cleanupTransferredToBlobUrl) {
      await res.cleanup();
    }
  }
}

async function handleFetchToBlobUrl(req: OffscreenFetchToBlobRequest, signal: AbortSignal) {
  const emit = req.trackProgress ? createProgressEmitter(req.recordId, req.filename, signal) : undefined;
  emit?.('downloading', tr('rt.fetchingSource'), 5, 0, undefined, true);

  let lastError = tr('rt.fetchFailed');
  const uniqueUrls = Array.from(new Set((req.urls || []).filter(Boolean)));

  for (const url of uniqueUrls) {
    for (const cred of ['omit', 'include'] as const) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
      try {
        const res = await fetch(url, { credentials: cred, signal });
        if (res.ok) {
          const mime =
            res.headers.get('content-type')?.split(';')[0]?.trim() ||
            req.mimeHint ||
            'application/octet-stream';
          const buffer = await readResponseWithProgress(
            res,
            (loaded, total) => {
              if (!emit) return;
              const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
              const pct = total > 0 ? Math.max(5, ratio * 90) : Math.min(86, 10 + loaded / 1_500_000);
              const sizeText =
                total > 0 ? `${formatBytes(loaded)} / ${formatBytes(total)}` : formatBytes(loaded);
              emit(
                'downloading',
                total > 0
                  ? tr('rt.fetchingPct', { pct: Math.round(ratio * 100), size: sizeText })
                  : tr('rt.fetchingSize', { size: sizeText }),
                pct,
                loaded,
                total || undefined,
              );
            },
            signal,
          );
          if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
          emit?.('uploading', tr('rt.writingLocal'), 95, buffer.byteLength, buffer.byteLength, true);
          const blobUrl = URL.createObjectURL(new Blob([buffer], { type: mime }));
          return { ok: true, blobUrl, size: buffer.byteLength, mime };
        }
        lastError = tr('rt.fetchHttpFailed', { status: res.status });
        if (res.status !== 401 && res.status !== 403) {
          break;
        }
      } catch (err) {
        if (signal.aborted || isAbortErr(err)) throw err;
        lastError = tr('rt.fetchErrFailed', { error: err instanceof Error ? err.message : String(err) });
      }
    }
  }
  throw new Error(lastError);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.locale) setActiveRuntimeLocale(message.locale);
  if (message?.type === 'OFFSCREEN_CANCEL_TASK' && message.recordId) {
    const ac = offscreenTaskAborts.get(String(message.recordId));
    if (ac && !ac.signal.aborted) {
      ac.abort(new DOMException('Cancelled', 'AbortError'));
    }
    sendResponse({ ok: Boolean(ac) });
    return false;
  }
  if (message?.type === 'OFFSCREEN_REMUX_HLS') {
    const req = message as OffscreenRemuxHlsRequest;
    runWithOffscreenAbort(req.recordId, (signal) => handleRemuxHls(req, signal))
      .then(sendResponse)
      .catch((err) =>
        sendResponse({
          ok: false,
          cancelled: isAbortErr(err),
          error: isAbortErr(err) ? 'SAVU_TASK_CANCELLED' : err instanceof Error ? err.message : String(err),
        }),
      );
    return true;
  }
  if (message?.type === 'OFFSCREEN_STITCH_SCREENSHOT') {
    stitchFullPageScreenshot(message as OffscreenStitchScreenshotRequest)
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) }));
    return true;
  }
  if (message?.type === 'OFFSCREEN_CONVERT_IMAGE') {
    convertImage(message as OffscreenConvertRequest)
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) }));
    return true;
  }
  if (message?.type === 'OFFSCREEN_REMUX_DASH') {
    const req = message as OffscreenRemuxDashRequest;
    runWithOffscreenAbort(req.recordId, (signal) => handleRemuxDash(req, signal))
      .then(sendResponse)
      .catch((err) =>
        sendResponse({
          ok: false,
          cancelled: isAbortErr(err),
          error: isAbortErr(err) ? 'SAVU_TASK_CANCELLED' : err instanceof Error ? err.message : String(err),
        }),
      );
    return true;
  }
  if (message?.type === 'OFFSCREEN_FETCH_TO_BLOB_URL') {
    const req = message as OffscreenFetchToBlobRequest;
    runWithOffscreenAbort(req.recordId, (signal) => handleFetchToBlobUrl(req, signal))
      .then(sendResponse)
      .catch((err) =>
        sendResponse({
          ok: false,
          cancelled: isAbortErr(err),
          error: isAbortErr(err) ? 'SAVU_TASK_CANCELLED' : err instanceof Error ? err.message : String(err),
        }),
      );
    return true;
  }
  if (message?.type === 'OFFSCREEN_REVOKE_BLOB_URL') {
    const req = message as OffscreenRevokeUrlRequest;
    if (req.blobUrl) {
      URL.revokeObjectURL(req.blobUrl);
      const cleanup = blobCleanupMap.get(req.blobUrl);
      if (cleanup) {
        blobCleanupMap.delete(req.blobUrl);
        cleanup().catch(() => {});
      }
    }
    sendResponse({ ok: true });
    return false;
  }
  return false;
});
