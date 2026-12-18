import { zipSync } from 'fflate';
import {
  applyAutoSubdir,
  cleanMediaTitleHint,
  extractOriginalUrlStem,
  formatBytes,
  formatMediaFilename,
  inferFormatFromUrl,
  normalizeMediaUrl,
  sanitizeFilename,
} from '../lib/filename';
import { getActiveRuntimeLocale, resolveLocale, t, tr } from '../lib/i18n';
import { getDefaultStorage, getSettings, getStorages, upsertRecord } from '../lib/storage';
import { readWebDavFile, uploadToWebDav } from '../lib/storage/webdav';
import type {
  ImageConvertMode,
  MediaCandidate,
  SaveHtmlPayload,
  SaveMediaPayload,
  SaveRecord,
  SaveScreenshotPayload,
  SaveTarget,
  ScreenshotMode,
} from '../lib/types';
import {
  getCloudBrandLabel,
  isSupportedCloudProfile,
  readCloudFile,
  uploadToCloudProfile,
} from './cloud-ops';
import {
  arrayBufferToBase64,
  base64ToUint8Array,
  convertViaOffscreen,
  downloadViaChrome,
  ensureOffscreenDocument,
  fetchAndPrepareBytes,
  uint8ToBase64,
} from './offscreen-bridge';
import {
  decrementActiveTasks,
  emitProgress,
  incrementActiveTasks,
  isAbortError,
  isTaskCancelled,
  progressOriginTab,
  registerTaskAbort,
  unregisterTaskAbort,
} from './progress';
import { handleSaveMedia } from './save-media';

export async function handleSaveHtml(payload: SaveHtmlPayload): Promise<SaveRecord> {
  const settings = await getSettings();
  const storages = await getStorages();
  const def = await getDefaultStorage();
  const profile = payload.target
    ? storages.find((s) => s.id === payload.target?.storageId) ?? def
    : def;

  let host = 'web';
  try {
    host = new URL(payload.pageUrl).hostname;
  } catch {
    // ignore
  }

  const effectiveDir = applyAutoSubdir(
    payload.target?.dir ?? profile.defaultDir,
    settings.autoSubdirRule,
    host,
    profile.kind,
  );
  const filename = sanitizeFilename(
    payload.filename.endsWith('.html') ? payload.filename : `${payload.filename}.html`,
  );

  const bytes = new TextEncoder().encode(payload.htmlContent);
  const record: SaveRecord = {
    id: `rec_html_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    entryPoint: payload.entryPoint,
    status: 'processing',
    kind: 'html',
    sourceUrl: payload.pageUrl,
    normalizedSourceUrl: normalizeMediaUrl(payload.pageUrl),
    sourcePageUrl: payload.pageUrl,
    sourceHost: host,
    sourcePageTitle: payload.pageTitle || host,
    originalFilename: filename,
    actualFilename: filename,
    target: {
      storageId: profile.id,
      storageName: profile.name,
      storageKind: profile.kind,
      storageBrand: profile.brand,
      dir: effectiveDir,
    },
    sizeBytes: bytes.byteLength,
    format: 'HTML',
    createdAt: Date.now(),
  };
  await upsertRecord(record);

  let hadError = false;
  incrementActiveTasks();
  try {
    if (profile.kind === 'local') {
      const dataUrl = `data:text/html;charset=utf-8;base64,${uint8ToBase64(bytes)}`;
      const { downloadId, actualPath } = await downloadViaChrome(dataUrl, effectiveDir, filename);
      record.status = 'completed';
      record.downloadId = downloadId;
      record.actualPath = actualPath;
    } else if (profile.kind === 'webdav' && profile.webdav) {
      const { actualFilename, remotePath } = await uploadToWebDav(
        profile.webdav,
        effectiveDir || '/',
        filename,
        bytes.buffer as ArrayBuffer,
        'text/html; charset=utf-8',
      );
      record.status = 'completed';
      record.actualFilename = actualFilename;
      record.actualPath = remotePath;
    } else if (isSupportedCloudProfile(profile)) {
      const { actualFilename, remotePath } = await uploadToCloudProfile(
        profile,
        effectiveDir || '/',
        filename,
        bytes,
        'text/html; charset=utf-8',
      );
      record.status = 'completed';
      record.actualFilename = actualFilename;
      record.actualPath = remotePath;
    } else {
      throw new Error(tr('rt.storageNoHtml'));
    }
    record.finishedAt = Date.now();
    await upsertRecord(record);
    return record;
  } catch (err) {
    hadError = true;
    record.status = 'failed';
    record.errorMessage = err instanceof Error ? err.message : String(err);
    record.finishedAt = Date.now();
    await upsertRecord(record);
    return record;
  } finally {
    decrementActiveTasks(hadError);
  }
}

function buildScreenshotFileName(
  pageTitle: string,
  host: string,
  suffix: string,
  stripHashtags = true,
): string {
  const cleaned = cleanMediaTitleHint(pageTitle, { stripHashtags, maxLength: 48 });
  const stem = sanitizeFilename((cleaned || host || 'screenshot').slice(0, 48));
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`;
  return `${stem || 'screenshot'}_${suffix}_${stamp}.png`;
}

export async function handleSaveScreenshot(
  payload: SaveScreenshotPayload,
  originTabId?: number,
): Promise<SaveRecord> {
  const settings = await getSettings();
  const locale = resolveLocale(settings.language);
  const storages = await getStorages();
  const def = await getDefaultStorage();
  const profile = payload.target
    ? storages.find((s) => s.id === payload.target?.storageId) ?? def
    : def;

  let host = 'web';
  try {
    host = new URL(payload.pageUrl).hostname;
  } catch {
    // ignore
  }

  const effectiveDir = applyAutoSubdir(
    payload.target?.dir ?? profile.defaultDir,
    settings.autoSubdirRule,
    host,
    profile.kind,
  );
  const filename = sanitizeFilename(
    payload.filename.endsWith('.png') ? payload.filename : `${payload.filename}.png`,
  );

  const commaIdx = payload.dataUrl.indexOf(',');
  const rawBase64 = commaIdx >= 0 ? payload.dataUrl.slice(commaIdx + 1) : payload.dataUrl;
  const bytes = base64ToUint8Array(rawBase64);
  const syntheticUrl = `savu://screenshot/${host}/${Date.now()}/${filename}`;

  const record: SaveRecord = {
    id: `rec_shot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    entryPoint: payload.entryPoint,
    status: 'processing',
    kind: 'image',
    sourceUrl: syntheticUrl,
    normalizedSourceUrl: syntheticUrl,
    sourcePageUrl: payload.pageUrl,
    sourceHost: host,
    sourcePageTitle: payload.pageTitle || host,
    originalFilename: filename,
    actualFilename: filename,
    target: {
      storageId: profile.id,
      storageName: profile.name,
      storageKind: profile.kind,
      storageBrand: profile.brand,
      dir: effectiveDir,
      favoriteLabel: payload.target?.favoriteLabel,
    },
    sizeBytes: bytes.byteLength,
    format: 'PNG',
    createdAt: Date.now(),
  };
  await upsertRecord(record);
  if (originTabId !== undefined) {
    progressOriginTab.set(record.id, originTabId);
  }

  let hadError = false;
  incrementActiveTasks();
  try {
    if (profile.kind === 'local') {
      emitProgress({
        recordId: record.id,
        filename,
        stage: 'uploading',
        stageLabel: tr('rt.savingShotLocal'),
        percent: 60,
        updatedAt: Date.now(),
      });
      const { downloadId, actualPath } = await downloadViaChrome(
        payload.dataUrl,
        effectiveDir,
        filename,
        payload.target?.saveAsDialog,
      );
      record.status = 'completed';
      record.downloadId = downloadId;
      record.actualPath = actualPath;
    } else if (profile.kind === 'webdav' && profile.webdav) {
      emitProgress({
        recordId: record.id,
        filename,
        stage: 'uploading',
        stageLabel: t(locale, 'shot.uploadingToast', {
          storage: profile.name,
          size: formatBytes(bytes.byteLength),
        }),
        percent: 35,
        loadedBytes: 0,
        totalBytes: bytes.byteLength,
        updatedAt: Date.now(),
      });
      const { actualFilename, remotePath } = await uploadToWebDav(
        profile.webdav,
        effectiveDir || '/',
        filename,
        new Blob([bytes as BlobPart], { type: 'image/png' }),
        'image/png',
      );
      record.status = 'completed';
      record.actualFilename = actualFilename;
      record.actualPath = remotePath;
    } else if (isSupportedCloudProfile(profile)) {
      const brandLabel = getCloudBrandLabel(profile.brand);
      emitProgress({
        recordId: record.id,
        filename,
        stage: 'uploading',
        stageLabel: t(locale, 'shot.uploadingToast', {
          storage: profile.name,
          size: formatBytes(bytes.byteLength),
        }),
        percent: 30,
        loadedBytes: 0,
        totalBytes: bytes.byteLength,
        updatedAt: Date.now(),
      });
      const { actualFilename, remotePath } = await uploadToCloudProfile(
        profile,
        effectiveDir || '/',
        filename,
        bytes,
        'image/png',
        (loaded, total) => {
          const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
          emitProgress({
            recordId: record.id,
            filename,
            stage: 'uploading',
            stageLabel: tr('rt.uploadingShotPct', {
              name: brandLabel,
              pct: Math.round(ratio * 100),
            }),
            percent: Math.round(30 + ratio * 68),
            loadedBytes: loaded,
            totalBytes: total,
            updatedAt: Date.now(),
          });
        },
      );
      record.status = 'completed';
      record.actualFilename = actualFilename;
      record.actualPath = remotePath;
    } else {
      throw new Error(tr('rt.storageNoShot'));
    }
    record.finishedAt = Date.now();
    await upsertRecord(record);
    emitProgress({
      recordId: record.id,
      filename: record.actualFilename,
      stage: 'completed',
      stageLabel: t(locale, 'shot.savedToast', { storage: profile.name }),
      percent: 100,
      updatedAt: Date.now(),
    });
    return record;
  } catch (err) {
    hadError = true;
    record.status = 'failed';
    record.errorMessage = err instanceof Error ? err.message : String(err);
    record.finishedAt = Date.now();
    await upsertRecord(record);
    emitProgress({
      recordId: record.id,
      filename: record.actualFilename,
      stage: 'failed',
      stageLabel: record.errorMessage || tr('rt.shotFailed'),
      percent: 0,
      updatedAt: Date.now(),
    });
    return record;
  } finally {
    decrementActiveTasks(hadError);
  }
}

export async function notifyTabToast(tabId: number | undefined, message: string): Promise<void> {
  if (tabId === undefined) return;
  await chrome.tabs
    .sendMessage(tabId, { type: 'SAVU_NOTIFY_TOAST', payload: { message } })
    .catch(() => {});
}

export async function ensureContentScriptForTab(tabId: number): Promise<void> {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'SAVU_HIDE_OVERLAYS_FOR_CAPTURE' });
  } catch {
    if (chrome.scripting?.executeScript) {
      await chrome.scripting
        .executeScript({ target: { tabId }, files: ['content-scripts/content.js'] })
        .catch(() => {});
      await new Promise((r) => setTimeout(r, 80));
      await chrome.tabs
        .sendMessage(tabId, { type: 'SAVU_HIDE_OVERLAYS_FOR_CAPTURE' })
        .catch(() => {});
    }
  }
}

export async function triggerScreenshotCapture(
  mode: ScreenshotMode,
  tab: chrome.tabs.Tab,
  target?: SaveTarget,
): Promise<{ ok: boolean; record?: SaveRecord; error?: string }> {
  if (tab.id === undefined || tab.windowId === undefined) {
    return { ok: false, error: tr('rt.noActiveTab') };
  }
  const tabId = tab.id;
  const pageUrl = tab.url || '';
  const pageTitle = tab.title || '';
  let host = 'web';
  try {
    host = new URL(pageUrl).hostname;
  } catch {
    // ignore
  }
  const settings = await getSettings();
  const locale = resolveLocale(settings.language);

  try {
    if (mode === 'region') {
      await ensureContentScriptForTab(tabId);
      await new Promise((r) => setTimeout(r, 40));
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
      const res = await chrome.tabs
        .sendMessage(tabId, { type: 'SAVU_START_REGION_CAPTURE', payload: { dataUrl } })
        .catch(() => null);
      if (!res?.ok) {
        return { ok: false, error: t(locale, 'shot.restrictedPage') };
      }
      return { ok: true };
    }

    if (mode === 'visible') {
      await chrome.tabs
        .sendMessage(tabId, { type: 'SAVU_HIDE_OVERLAYS_FOR_CAPTURE' })
        .catch(() => {});
      await new Promise((r) => setTimeout(r, 40));
      let dataUrl = '';
      try {
        dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
      } finally {
        await chrome.tabs
          .sendMessage(tabId, { type: 'SAVU_RESTORE_OVERLAYS_AFTER_CAPTURE' })
          .catch(() => {});
      }
      await notifyTabToast(tabId, t(locale, 'shot.capturingVisible'));
      const record = await handleSaveScreenshot(
        {
          dataUrl,
          filename: buildScreenshotFileName(pageTitle, host, 'visible'),
          pageUrl,
          pageTitle,
          target,
          entryPoint: 'screenshot',
        },
        tabId,
      );
      if (record.status === 'completed') {
        await notifyTabToast(
          tabId,
          t(locale, 'shot.savedToast', { storage: record.target.storageName }),
        );
        return { ok: true, record };
      }
      await notifyTabToast(
        tabId,
        t(locale, 'shot.saveFailed', { error: record.errorMessage || '' }),
      );
      return { ok: false, record, error: record.errorMessage };
    }

    // Full-page scrolling screenshot
    await ensureContentScriptForTab(tabId);
    const prep = await chrome.tabs
      .sendMessage(tabId, { type: 'SAVU_FULLPAGE_PREPARE' })
      .catch(() => null);
    if (!prep?.ok) {
      return { ok: false, error: t(locale, 'shot.restrictedPage') };
    }

    const viewportWidth = Math.max(1, Number(prep.viewportWidth) || 1280);
    const viewportHeight = Math.max(1, Number(prep.viewportHeight) || 800);
    const dpr = Math.max(1, Number(prep.dpr) || 1);
    const maxCssHeight = Math.floor(16000 / dpr);
    const totalHeight = Math.min(
      maxCssHeight,
      Math.max(viewportHeight, Number(prep.totalHeight) || viewportHeight),
    );

    const positions: number[] = [];
    for (let y = 0; y < totalHeight; y += viewportHeight) {
      const clampedY = Math.min(y, Math.max(0, totalHeight - viewportHeight));
      if (positions.length === 0 || positions[positions.length - 1] !== clampedY) {
        positions.push(clampedY);
      }
      if (positions.length >= 20) break;
    }

    const tiles: Array<{ dataUrl: string; y: number }> = [];
    try {
      for (let i = 0; i < positions.length; i++) {
        const targetY = positions[i];
        const scrolled = await chrome.tabs
          .sendMessage(tabId, {
            type: 'SAVU_FULLPAGE_SCROLL',
            payload: { y: targetY, isFirst: i === 0 },
          })
          .catch(() => null);
        await new Promise((r) => setTimeout(r, i === 0 ? 120 : 560));
        const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
        tiles.push({ dataUrl, y: Number(scrolled?.actualY ?? targetY) });
      }
    } finally {
      await chrome.tabs.sendMessage(tabId, { type: 'SAVU_FULLPAGE_RESTORE' }).catch(() => {});
    }

    let finalDataUrl = tiles[0]?.dataUrl || '';
    let finalW: number | undefined;
    let finalH: number | undefined;

    if (tiles.length > 1) {
      await notifyTabToast(tabId, t(locale, 'shot.stitchingToast'));
      await ensureOffscreenDocument();
      const stitched = await chrome.runtime.sendMessage({
        type: 'OFFSCREEN_STITCH_SCREENSHOT',
        locale: getActiveRuntimeLocale(),
        tiles,
        totalHeight,
        viewportWidth,
        viewportHeight,
      });
      if (!stitched?.ok || !stitched.dataUrl) {
        const err = stitched?.error || tr('rt.stitchFailed');
        await notifyTabToast(tabId, t(locale, 'shot.saveFailed', { error: err }));
        return { ok: false, error: err };
      }
      finalDataUrl = stitched.dataUrl;
      finalW = stitched.width;
      finalH = stitched.height;
    } else {
      await notifyTabToast(tabId, t(locale, 'shot.capturingVisible'));
    }

    const record = await handleSaveScreenshot(
      {
        dataUrl: finalDataUrl,
        filename: buildScreenshotFileName(pageTitle, host, 'fullpage'),
        pageUrl,
        pageTitle,
        target,
        entryPoint: 'screenshot',
        width: finalW,
        height: finalH,
      },
      tabId,
    );
    if (record.status === 'completed') {
      await notifyTabToast(
        tabId,
        t(locale, 'shot.savedToast', { storage: record.target.storageName }),
      );
      return { ok: true, record };
    }
    await notifyTabToast(
      tabId,
      t(locale, 'shot.saveFailed', { error: record.errorMessage || '' }),
    );
    return { ok: false, record, error: record.errorMessage };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await notifyTabToast(tabId, t(locale, 'shot.saveFailed', { error: msg }));
    return { ok: false, error: msg };
  }
}

export async function handleSaveBatch(payload: {
  items: MediaCandidate[];
  target: SaveTarget;
  pageUrl: string;
  pageTitle: string;
  convertMode?: ImageConvertMode;
  entryPoint?: SaveMediaPayload['entryPoint'];
}) {
  const settings = await getSettings();
  const batchId = `batch_${Date.now()}`;
  const convertMode = payload.convertMode ?? settings.imageConvertMode;
  const cleanPage = cleanMediaTitleHint(payload.pageTitle, { stripHashtags: false });

  // Pre-compute clean formatted names & auto-index colliding stems in the same batch (e.g. XHS multi-image note -> _01, _02)
  const previewNames = payload.items.map((item) => {
    if (item.customFilename) return item.filename;
    const extMatch = item.filename.match(/\.([a-z0-9]{2,5})$/i);
    const ext = extMatch?.[1]?.toLowerCase() || inferFormatFromUrl(item.url, item.kind);
    const titleIsPageFallback =
      item.kind === 'image' && (!item.titleHint || item.titleHint === cleanPage);
    return formatMediaFilename(
      {
        url: item.url,
        kind: item.kind,
        ext,
        titleHint: item.titleHint,
        authorHint: item.authorHint,
        pageUrl: payload.pageUrl,
        pageTitle: payload.pageTitle,
        originalNameHint: item.originalNameHint || extractOriginalUrlStem(item.url),
        resolution: item.height ? `${item.height}P` : undefined,
        titleIsPageFallback,
      },
      settings,
    );
  });
  const nameCounts = new Map<string, number>();
  for (const n of previewNames) {
    const k = n.toLowerCase();
    nameCounts.set(k, (nameCounts.get(k) || 0) + 1);
  }
  const hasIndexToken =
    settings.filenameRule === 'custom' && /\{index\}/i.test(settings.customFilenameTemplate || '');
  const seenByStem = new Map<string, number>();
  const indexedBatchItems = payload.items.map((item, idx) => {
    const k = previewNames[idx].toLowerCase();
    const needsIndex = hasIndexToken || (nameCounts.get(k) || 0) > 1;
    let batchIndex: number | undefined;
    if (needsIndex) {
      if (hasIndexToken) {
        batchIndex = idx + 1;
      } else {
        const next = (seenByStem.get(k) || 0) + 1;
        seenByStem.set(k, next);
        batchIndex = next;
      }
    }
    const extMatch = item.filename.match(/\.([a-z0-9]{2,5})$/i);
    const ext = extMatch?.[1]?.toLowerCase() || inferFormatFromUrl(item.url, item.kind);
    const titleIsPageFallback =
      item.kind === 'image' && (!item.titleHint || item.titleHint === cleanPage);
    const resolvedName = item.customFilename
      ? item.filename
      : formatMediaFilename(
          {
            url: item.url,
            kind: item.kind,
            ext,
            titleHint: item.titleHint,
            authorHint: item.authorHint,
            pageUrl: payload.pageUrl,
            pageTitle: payload.pageTitle,
            originalNameHint: item.originalNameHint || extractOriginalUrlStem(item.url),
            resolution: item.height ? `${item.height}P` : undefined,
            titleIsPageFallback,
            batchIndex,
          },
          settings,
        );
    return { item: { ...item, filename: resolvedName }, batchIndex };
  });

  if (
    payload.target.storageKind === 'local' &&
    settings.localBatchZipEnabled &&
    payload.items.length >= settings.localBatchZipThreshold &&
    !payload.items.some((item) => item.requiresMux || item.format === 'HLS')
  ) {
    const results: SaveRecord[] = [];
    let host = 'web';
    try {
      host = new URL(payload.pageUrl).hostname;
    } catch {
      // ignore
    }
    const effectiveDir = applyAutoSubdir(
      payload.target.dir,
      settings.autoSubdirRule,
      host,
      'local',
    );
    const zipEntries: Record<string, Uint8Array> = {};
    const usedNames = new Set<string>();
    const okCandidates: Array<{
      candidate: MediaCandidate;
      zipName: string;
      size: number;
      format: string;
    }> = [];

    incrementActiveTasks();
    try {
      for (const { item } of indexedBatchItems) {
        try {
          if (item.requiresMux) {
            throw new Error(tr('rt.dashNoZip'));
          }
          const prepared = await fetchAndPrepareBytes(item, convertMode, payload.pageUrl);
          let uniqueName = prepared.filename;
          let counter = 1;
          const dot = uniqueName.lastIndexOf('.');
          const stem = dot > 0 ? uniqueName.slice(0, dot) : uniqueName;
          const ext = dot > 0 ? uniqueName.slice(dot) : '';
          while (usedNames.has(uniqueName.toLowerCase())) {
            uniqueName = `${stem} (${counter++})${ext}`;
          }
          usedNames.add(uniqueName.toLowerCase());
          zipEntries[uniqueName] = new Uint8Array(prepared.buffer);
          okCandidates.push({
            candidate: item,
            zipName: uniqueName,
            size: prepared.buffer.byteLength,
            format: prepared.format,
          });
        } catch (err) {
          const failRec: SaveRecord = {
            id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            batchId,
            entryPoint: payload.entryPoint ?? 'batch',
            status: 'failed',
            kind: item.kind,
            sourceUrl: item.url,
            normalizedSourceUrl: normalizeMediaUrl(item.url),
            sourcePageUrl: payload.pageUrl,
            sourceHost: host,
            sourcePageTitle: payload.pageTitle || host,
            originalFilename: item.filename,
            actualFilename: item.filename,
            target: { ...payload.target, dir: effectiveDir },
            format: item.format,
            errorMessage: err instanceof Error ? err.message : String(err),
            createdAt: Date.now(),
            finishedAt: Date.now(),
          };
          await upsertRecord(failRec);
          results.push(failRec);
        }
      }

      if (okCandidates.length > 0) {
        const zipped = zipSync(zipEntries, { level: 1 });
        const now = new Date();
        const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
        const zipFilename = sanitizeFilename(`savu_${host}_${stamp}.zip`);
        const dataUrl = `data:application/zip;base64,${uint8ToBase64(zipped)}`;
        const { downloadId, actualPath } = await downloadViaChrome(
          dataUrl,
          effectiveDir,
          zipFilename,
        );

        for (const okItem of okCandidates) {
          const rec: SaveRecord = {
            id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            batchId,
            entryPoint: payload.entryPoint ?? 'batch',
            status: 'completed',
            kind: okItem.candidate.kind,
            sourceUrl: okItem.candidate.url,
            normalizedSourceUrl: normalizeMediaUrl(okItem.candidate.url),
            sourcePageUrl: payload.pageUrl,
            sourceHost: host,
            sourcePageTitle: payload.pageTitle || host,
            originalFilename: okItem.candidate.filename,
            actualFilename: `${zipFilename}/${okItem.zipName}`,
            target: { ...payload.target, dir: effectiveDir },
            actualPath,
            downloadId,
            sizeBytes: okItem.size,
            format: okItem.format,
            createdAt: Date.now(),
            finishedAt: Date.now(),
          };
          await upsertRecord(rec);
          results.push(rec);
        }
      }
      return { ok: true, batchId, zipped: true, results };
    } finally {
      decrementActiveTasks(false);
    }
  }

  const results: SaveRecord[] = [];
  const concurrency = 3;
  const queue = [...indexedBatchItems];
  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length > 0) {
      const entry = queue.shift();
      if (!entry) break;
      const rec = await handleSaveMedia({
        candidate: entry.item,
        target: payload.target,
        entryPoint: payload.entryPoint ?? 'batch',
        pageUrl: payload.pageUrl,
        pageTitle: payload.pageTitle,
        convertMode,
        batchId,
        batchIndex: entry.batchIndex,
      });
      results.push(rec);
    }
  });
  await Promise.all(workers);
  return { ok: true, batchId, zipped: false, results };
}

export async function handlePrepareClipboardPng(
  url: string,
): Promise<{ ok: boolean; base64?: string; error?: string }> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const mime = res.headers.get('content-type') || 'image/png';
    const buf = await res.arrayBuffer();
    if (mime.includes('image/png')) {
      return { ok: true, base64: await arrayBufferToBase64(buf) };
    }
    const converted = await convertViaOffscreen(buf, mime, 'png');
    return { ok: true, base64: await arrayBufferToBase64(converted.buffer) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function readRemoteFileBase64(
  storageId: string,
  remotePath: string,
): Promise<{ ok: boolean; base64?: string; mime?: string; size?: number; error?: string }> {
  const storages = await getStorages();
  const profile = storages.find((s) => s.id === storageId);
  if (isSupportedCloudProfile(profile)) {
    const { blob, contentType } = await readCloudFile(profile, remotePath);
    const base64 = await arrayBufferToBase64(await blob.arrayBuffer());
    return { ok: true, base64, mime: contentType, size: blob.size };
  }
  if (!profile?.webdav) return { ok: false, error: tr('rt.noRemoteStorage') };
  const { blob, contentType } = await readWebDavFile(profile.webdav, remotePath);
  const base64 = await arrayBufferToBase64(await blob.arrayBuffer());
  return { ok: true, base64, mime: contentType, size: blob.size };
}

export async function handleUploadDroppedLocalFile(payload: {
  storageId: string;
  dir: string;
  filename: string;
  mime: string;
  base64: string;
}): Promise<SaveRecord> {
  const storages = await getStorages();
  const profile = storages.find((s) => s.id === payload.storageId);
  if (!profile) {
    throw new Error('Target storage not found');
  }
  const effectiveDir = payload.dir || profile.defaultDir || '/';
  const filename = sanitizeFilename(payload.filename || 'file');
  const mime = payload.mime || 'application/octet-stream';
  const bytes = base64ToUint8Array(payload.base64);
  const extMatch = filename.match(/\.([a-z0-9]{2,5})$/i);
  const format = (extMatch?.[1] || 'FILE').toUpperCase();
  const kind: SaveRecord['kind'] = mime.startsWith('video/')
    ? 'video'
    : mime.startsWith('audio/')
      ? 'audio'
      : 'image';
  const syntheticUrl = `savu://local-drop/${Date.now()}/${filename}`;

  const record: SaveRecord = {
    id: `rec_drop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    entryPoint: 'drag',
    status: 'processing',
    kind,
    sourceUrl: syntheticUrl,
    normalizedSourceUrl: syntheticUrl,
    sourcePageUrl: 'file://local',
    sourceHost: 'local',
    sourcePageTitle: 'Local Drop',
    originalFilename: filename,
    actualFilename: filename,
    target: {
      storageId: profile.id,
      storageName: profile.name,
      storageKind: profile.kind,
      storageBrand: profile.brand,
      dir: effectiveDir,
      skipAutoSubdir: true,
    },
    sizeBytes: bytes.byteLength,
    format,
    createdAt: Date.now(),
  };
  await upsertRecord(record);
  const taskAc = registerTaskAbort(record.id);
  const taskSignal = taskAc.signal;

  let hadError = false;
  incrementActiveTasks();
  try {
    emitProgress({
      recordId: record.id,
      filename,
      stage: 'uploading',
      stageLabel: `${profile.name} · ${formatBytes(bytes.byteLength)}`,
      percent: 25,
      loadedBytes: 0,
      totalBytes: bytes.byteLength,
      updatedAt: Date.now(),
    });
    if (profile.kind === 'webdav' && profile.webdav) {
      const { actualFilename, remotePath } = await uploadToWebDav(
        profile.webdav,
        effectiveDir,
        filename,
        new Blob([bytes as BlobPart], { type: mime }),
        mime,
        taskSignal,
      );
      record.actualFilename = actualFilename;
      record.actualPath = remotePath;
    } else if (isSupportedCloudProfile(profile)) {
      const { actualFilename, remotePath } = await uploadToCloudProfile(
        profile,
        effectiveDir,
        filename,
        bytes,
        mime,
        (loaded, total) => {
          const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
          emitProgress({
            recordId: record.id,
            filename,
            stage: 'uploading',
            stageLabel: `${profile.name} · ${Math.round(ratio * 100)}%`,
            percent: Math.round(25 + ratio * 73),
            loadedBytes: loaded,
            totalBytes: total,
            updatedAt: Date.now(),
          });
        },
        taskSignal,
      );
      record.actualFilename = actualFilename;
      record.actualPath = remotePath;
    } else {
      throw new Error('Target storage does not support direct remote upload');
    }
    record.status = 'completed';
    record.finishedAt = Date.now();
    await upsertRecord(record);
    emitProgress({
      recordId: record.id,
      filename: record.actualFilename,
      stage: 'completed',
      stageLabel: `${profile.name} · ${effectiveDir}`,
      percent: 100,
      updatedAt: Date.now(),
    });
    return record;
  } catch (err) {
    if (isTaskCancelled(record.id) || isAbortError(err)) {
      hadError = false;
      record.status = 'cancelled';
      record.errorMessage = undefined;
      record.finishedAt = Date.now();
      await upsertRecord(record);
      emitProgress({
        recordId: record.id,
        filename: record.actualFilename,
        stage: 'cancelled',
        stageLabel: tr('rt.taskCancelled'),
        percent: 0,
        updatedAt: Date.now(),
      });
      return record;
    }
    hadError = true;
    record.status = 'failed';
    record.errorMessage = err instanceof Error ? err.message : String(err);
    record.finishedAt = Date.now();
    await upsertRecord(record);
    emitProgress({
      recordId: record.id,
      filename: record.actualFilename,
      stage: 'failed',
      stageLabel: record.errorMessage || 'Upload failed',
      percent: 0,
      updatedAt: Date.now(),
    });
    return record;
  } finally {
    unregisterTaskAbort(record.id);
    decrementActiveTasks(hadError);
  }
}
