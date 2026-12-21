import {
  ensureCloudDir,
  isSupportedCloudProfile,
  listCloudDir,
  readCloudFile,
} from '../background/cloud-ops';
import {
  cleanupStaleProcessingRecords,
  ensureContentScriptOnTabIfNeeded,
  reinjectContentScriptIntoActiveTab,
  setupContextMenus,
} from '../background/context-menus';
import { setupMediaRefererRules, withTempRefererRules } from '../background/dnr';
import { arrayBufferToBase64 } from '../background/offscreen-bridge';
import {
  activeProgress,
  cancelTask,
  emitProgress,
  refreshTabResourceBadge,
  resetToolbarBadgeOnStartup,
  tabDomCounts,
  tabDomMediaUrls,
  tabSidepanelCountOverride,
  verifiedContentTabs,
} from '../background/progress';
import { handleSaveMedia } from '../background/save-media';
import {
  ensureContentScriptForTab,
  handlePrepareClipboardPng,
  handleSaveBatch,
  handleSaveHtml,
  handleSaveScreenshot,
  handleUploadDroppedLocalFile,
  readRemoteFileBase64,
  triggerScreenshotCapture,
} from '../background/save-page';
import { ensureUploadInterceptMainHook } from '../background/upload-intercept';
import { getCloudProviderByAuthMessage } from '../lib/cloud/registry';
import {
  extractOriginalUrlStem,
  inferFilenameFromUrl,
  inferFormatFromUrl,
  sanitizeFilename,
} from '../lib/filename';
import { resolveLocale, setActiveRuntimeLocale, t, tr } from '../lib/i18n';
import { type HlsManifestMeta, parseHlsManifestMeta } from '../lib/media/hls-meta';
import { getSniffedCandidatesForTab, initMediaSniffer } from '../lib/media/media-sniffer';
import {
  getDefaultStorage,
  getFavorites,
  getRecords,
  getSettings,
  getStorages,
  toggleDisabledPage,
  toggleHostBlacklist,
  toggleUploadInterceptHost,
  toggleUploadInterceptPage,
  updateSettings,
  upsertStorage,
} from '../lib/storage';
import {
  ensureWebDavDir,
  listWebDavDir,
  readWebDavFile,
  testWebDavConnection,
} from '../lib/storage/webdav';
import type {
  MediaCandidate,
  RuntimeMessage,
  SaveProgressInfo,
  ScreenshotMode,
  StorageProfile,
} from '../lib/types';

export default defineBackground(() => {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});
  getSettings()
    .then((s) => setActiveRuntimeLocale(resolveLocale(s.language)))
    .catch(() => {});
  setupMediaRefererRules();
  initMediaSniffer((tabId) => {
    refreshTabResourceBadge(tabId);
    chrome.runtime
      .sendMessage({ type: 'SAVU_TAB_MEDIA_UPDATED', payload: { tabId } })
      .catch(() => {});
  });
  cleanupStaleProcessingRecords();
  resetToolbarBadgeOnStartup();

  chrome.tabs.onRemoved.addListener((tabId) => {
    tabDomCounts.delete(tabId);
    tabDomMediaUrls.delete(tabId);
    tabSidepanelCountOverride.delete(tabId);
    verifiedContentTabs.delete(tabId);
  });
  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === 'loading') {
      verifiedContentTabs.delete(tabId);
    }
    if (changeInfo.url) {
      tabDomCounts.delete(tabId);
      tabDomMediaUrls.delete(tabId);
      tabSidepanelCountOverride.delete(tabId);
      refreshTabResourceBadge(tabId);
    }
  });
  chrome.tabs.onActivated.addListener(({ tabId }) => {
    refreshTabResourceBadge(tabId);
    ensureContentScriptOnTabIfNeeded(tabId);
  });

  chrome.runtime.onInstalled.addListener((details) => {
    setupContextMenus();
    setupMediaRefererRules();
    reinjectContentScriptIntoActiveTab();
    if (details.reason === 'install') {
      chrome.tabs
        .create({ url: chrome.runtime.getURL('options.html?welcome=1#storage') })
        .catch(() => {});
    }
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes.savu_settings) {
      const oldLang = (changes.savu_settings.oldValue as { language?: string } | undefined)?.language;
      const newLang = (changes.savu_settings.newValue as { language?: string } | undefined)?.language;
      if (oldLang !== newLang) {
        setActiveRuntimeLocale(resolveLocale(newLang as Parameters<typeof resolveLocale>[0]));
        setupContextMenus();
      }
    }
  });

  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (!tab?.id || !tab.url) return;

    if (info.menuItemId === 'savu-open-sidepanel') {
      await chrome.sidePanel?.open?.({ tabId: tab.id }).catch(() => {});
      return;
    }

    if (info.menuItemId === 'savu-quick-collect') {
      const targetTabId = tab.id;
      await chrome.tabs.sendMessage(targetTabId, { type: 'SAVU_OPEN_QUICK_COLLECT' }).catch(async () => {
        await chrome.sidePanel?.open?.({ tabId: targetTabId }).catch(() => {});
      });
      return;
    }

    if (info.menuItemId === 'savu-save-html') {
      const snap = await chrome.tabs
        .sendMessage(tab.id, { type: 'SAVU_CAPTURE_HTML_SNAPSHOT' })
        .catch(() => null);
      if (snap?.ok && snap.htmlContent) {
        await handleSaveHtml({
          htmlContent: snap.htmlContent,
          filename: snap.filename || `${sanitizeFilename(tab.title || 'webpage')}.html`,
          pageUrl: tab.url,
          pageTitle: tab.title || '',
          entryPoint: 'context_menu',
        });
      }
      return;
    }

    if (
      info.menuItemId === 'savu-capture-region' ||
      info.menuItemId === 'savu-capture-visible' ||
      info.menuItemId === 'savu-capture-fullpage'
    ) {
      const mode: ScreenshotMode =
        info.menuItemId === 'savu-capture-region'
          ? 'region'
          : info.menuItemId === 'savu-capture-visible'
            ? 'visible'
            : 'fullpage';
      await triggerScreenshotCapture(mode, tab).catch(() => {});
      return;
    }

    if (info.menuItemId === 'savu-toggle-upload-intercept-page') {
      try {
        const parsed = new URL(tab.url);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          const pageKey = `${parsed.origin}${parsed.pathname}`;
          const { settings, enabled } = await toggleUploadInterceptPage(pageKey);
          const locale = resolveLocale(settings.language);
          if (enabled) await ensureUploadInterceptMainHook(tab.id);
          await chrome.tabs
            .sendMessage(tab.id, {
              type: 'SAVU_NOTIFY_TOAST',
              payload: {
                message: t(
                  locale,
                  enabled ? 'ctx.uploadInterceptPageOn' : 'ctx.uploadInterceptPageOff',
                ),
              },
            })
            .catch(() => {});
        }
      } catch {
        // ignore
      }
      return;
    }

    if (info.menuItemId === 'savu-toggle-upload-intercept-host') {
      try {
        const parsed = new URL(tab.url);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          const host = parsed.hostname;
          const { settings, enabled } = await toggleUploadInterceptHost(host);
          const locale = resolveLocale(settings.language);
          if (enabled) await ensureUploadInterceptMainHook(tab.id);
          await chrome.tabs
            .sendMessage(tab.id, {
              type: 'SAVU_NOTIFY_TOAST',
              payload: {
                message: t(
                  locale,
                  enabled ? 'ctx.uploadInterceptHostOn' : 'ctx.uploadInterceptHostOff',
                  { host },
                ),
              },
            })
            .catch(() => {});
        }
      } catch {
        // ignore
      }
      return;
    }

    if (info.menuItemId === 'savu-blacklist-host') {
      try {
        const host = new URL(tab.url).hostname;
        await toggleHostBlacklist(host, true);
      } catch {
        // ignore
      }
      return;
    }

    if (info.menuItemId === 'savu-save-media' && info.srcUrl) {
      const def = await getDefaultStorage();
      const mediaKind =
        info.mediaType === 'video' ? 'video' : info.mediaType === 'audio' ? 'audio' : 'image';
      const inferredFmt = inferFormatFromUrl(info.srcUrl, mediaKind);
      const origStem = extractOriginalUrlStem(info.srcUrl);
      await handleSaveMedia({
        candidate: {
          id: `ctx:${info.srcUrl}`,
          kind: mediaKind,
          url: info.srcUrl,
          filename: inferFilenameFromUrl(info.srcUrl, mediaKind, tab.title || undefined, {
            pageUrl: tab.url,
            titleIsPageFallback: mediaKind === 'image',
          }),
          originalNameHint: origStem || undefined,
          format: inferredFmt.toUpperCase(),
        },
        target: {
          storageId: def.id,
          storageName: def.name,
          storageKind: def.kind,
          storageBrand: def.brand,
          dir: def.defaultDir,
        },
        entryPoint: 'context_menu',
        pageUrl: tab.url,
        pageTitle: tab.title || '',
      });
    }
  });

  chrome.commands.onCommand.addListener(async (command) => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    if (
      command === 'capture-region' ||
      command === 'capture-visible' ||
      command === 'capture-fullpage'
    ) {
      const mode: ScreenshotMode =
        command === 'capture-region'
          ? 'region'
          : command === 'capture-visible'
            ? 'visible'
            : 'fullpage';
      await triggerScreenshotCapture(mode, tab).catch(() => {});
      return;
    }

    if (command !== 'toggle-blacklist' || !tab.url) return;
    try {
      const host = new URL(tab.url).hostname;
      await toggleHostBlacklist(host);
    } catch {
      // ignore
    }
  });

  // Bidirectional drag-and-drop bridge between active webpage and Side Panel
  let lastDraggedWebImage: {
    candidate: MediaCandidate;
    pageUrl: string;
    pageTitle: string;
    tabId?: number;
    ts: number;
  } | null = null;

  let activeSidebarDrag: {
    storageId: string;
    storageName: string;
    path: string;
    name: string;
    mime?: string;
    ts: number;
    prefetchPromise?: Promise<{ ok: boolean; base64?: string; mime?: string; error?: string }>;
  } | null = null;

  async function resolveWebDavCreds(payload: {
    baseUrl?: string;
    username?: string;
    password?: string;
    storageId?: string;
  }) {
    if (payload.baseUrl) {
      return {
        baseUrl: payload.baseUrl,
        username: payload.username || '',
        password: payload.password || '',
      };
    }
    if (payload.storageId) {
      const storages = await getStorages();
      const profile = storages.find((s) => s.id === payload.storageId) as
        | StorageProfile
        | undefined;
      return profile?.webdav;
    }
    return undefined;
  }

  chrome.runtime.onMessage.addListener((rawMsg, sender, sendResponse) => {
    if (rawMsg?.type === 'OFFSCREEN_PROGRESS' && rawMsg.payload) {
      emitProgress(rawMsg.payload as SaveProgressInfo);
      sendResponse({ ok: true });
      return false;
    }
    const msg = rawMsg as RuntimeMessage;
    if (!msg?.type) return false;

    const run = async () => {
      switch (msg.type) {
        case 'SAVU_GET_STATE': {
          const [storages, favorites, settings, records] = await Promise.all([
            getStorages(),
            getFavorites(),
            getSettings(),
            getRecords(),
          ]);
          return { ok: true, storages, favorites, settings, records };
        }
        case 'SAVU_GET_ACTIVE_PROGRESS': {
          return { ok: true, items: Array.from(activeProgress.values()) };
        }
        case 'SAVU_CANCEL_TASK': {
          const ok = await cancelTask(msg.payload.recordId);
          return { ok };
        }
        case 'SAVU_SAVE_MEDIA': {
          const record = await handleSaveMedia(msg.payload, sender.tab?.id);
          return { ok: record.status === 'completed', record };
        }
        case 'SAVU_SAVE_SCREENSHOT': {
          const record = await handleSaveScreenshot(msg.payload, sender.tab?.id);
          return { ok: record.status === 'completed', record };
        }
        case 'SAVU_CAPTURE_SCREENSHOT': {
          const targetTab =
            msg.payload.tabId !== undefined
              ? await chrome.tabs.get(msg.payload.tabId).catch(() => null)
              : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
          if (!targetTab) return { ok: false, error: tr('rt.noActiveTab') };
          return triggerScreenshotCapture(msg.payload.mode, targetTab, msg.payload.target);
        }
        case 'SAVU_SAVE_HTML': {
          const record = await handleSaveHtml(msg.payload);
          return { ok: record.status === 'completed', record };
        }
        case 'SAVU_SAVE_BATCH': {
          return handleSaveBatch(msg.payload);
        }
        case 'SAVU_PREPARE_CLIPBOARD_PNG': {
          return handlePrepareClipboardPng(msg.payload.url);
        }
        case 'SAVU_TOGGLE_BLACKLIST': {
          const settings = await toggleHostBlacklist(msg.payload.host, msg.payload.blocked);
          return { ok: true, settings };
        }
        case 'SAVU_DISABLE_PAGE': {
          const settings = await toggleDisabledPage(msg.payload.pageKey, msg.payload.disabled);
          return { ok: true, settings };
        }
        case 'SAVU_TOGGLE_UPLOAD_INTERCEPT_HOST': {
          const { settings, enabled } = await toggleUploadInterceptHost(
            msg.payload.host,
            msg.payload.enabled,
          );
          if (enabled && sender.tab?.id !== undefined) {
            await ensureUploadInterceptMainHook(sender.tab.id);
          }
          return { ok: true, settings, enabled };
        }
        case 'SAVU_TOGGLE_UPLOAD_INTERCEPT_PAGE': {
          const { settings, enabled } = await toggleUploadInterceptPage(
            msg.payload.pageKey,
            msg.payload.enabled,
          );
          if (enabled && sender.tab?.id !== undefined) {
            await ensureUploadInterceptMainHook(sender.tab.id);
          }
          return { ok: true, settings, enabled };
        }
        case 'SAVU_ENSURE_UPLOAD_INTERCEPT_HOOK': {
          if (sender.tab?.id !== undefined) {
            await ensureUploadInterceptMainHook(sender.tab.id);
          }
          return { ok: true };
        }
        case 'SAVU_UPDATE_SETTINGS': {
          const settings = await updateSettings(msg.payload);
          if (msg.payload.language !== undefined) {
            setupContextMenus();
          }
          return { ok: true, settings };
        }
        case 'SAVU_WEBDAV_TEST': {
          return testWebDavConnection(
            {
              baseUrl: msg.payload.baseUrl,
              username: msg.payload.username,
              password: msg.payload.password,
            },
            msg.payload.dir,
          );
        }
        case 'SAVU_ONEDRIVE_AUTH':
        case 'SAVU_BAIDU_AUTH':
        case 'SAVU_DROPBOX_AUTH':
        case 'SAVU_GOOGLEDRIVE_AUTH': {
          const provider = getCloudProviderByAuthMessage(msg.type)!;
          const existingList = await getStorages();
          const { profile, makeDefault } = await provider.connectAndBuildProfile({
            clientId: msg.payload?.clientId,
            storageId: msg.payload?.storageId,
            setAsDefault: msg.payload?.setAsDefault,
            existingList,
          });
          await upsertStorage(profile, makeDefault);
          return { ok: true, storage: profile };
        }
        case 'SAVU_WEBDAV_LIST': {
          if (!msg.payload.baseUrl && msg.payload.storageId) {
            const storages = await getStorages();
            const profile = storages.find((s) => s.id === msg.payload.storageId);
            if (isSupportedCloudProfile(profile)) {
              const entries = await listCloudDir(profile, msg.payload.dir);
              return { ok: true, entries };
            }
          }
          const creds = await resolveWebDavCreds(msg.payload);
          if (!creds) return { ok: false, error: tr('rt.noRemoteCreds') };
          const entries = await listWebDavDir(creds, msg.payload.dir);
          return { ok: true, entries };
        }
        case 'SAVU_WEBDAV_MKDIR': {
          if (!msg.payload.baseUrl && msg.payload.storageId) {
            const storages = await getStorages();
            const profile = storages.find((s) => s.id === msg.payload.storageId);
            if (isSupportedCloudProfile(profile)) {
              await ensureCloudDir(profile, msg.payload.dir);
              return { ok: true };
            }
          }
          const creds = await resolveWebDavCreds(msg.payload);
          if (!creds) return { ok: false, error: tr('rt.noRemoteCreds') };
          await ensureWebDavDir(creds, msg.payload.dir);
          return { ok: true };
        }
        case 'SAVU_WEBDAV_READ_FILE': {
          const storages = await getStorages();
          const profile = storages.find((s) => s.id === msg.payload.storageId);
          if (isSupportedCloudProfile(profile)) {
            const { blob, contentType } = await readCloudFile(profile, msg.payload.path);
            const base64 = await arrayBufferToBase64(await blob.arrayBuffer());
            return { ok: true, base64, mime: contentType, size: blob.size };
          }
          if (!profile?.webdav) return { ok: false, error: tr('rt.noRemoteStorage') };
          const { blob, contentType } = await readWebDavFile(profile.webdav, msg.payload.path);
          const base64 = await arrayBufferToBase64(await blob.arrayBuffer());
          return { ok: true, base64, mime: contentType, size: blob.size };
        }
        case 'SAVU_READ_RECORD_FILE': {
          const [records, storages] = await Promise.all([getRecords(), getStorages()]);
          const rec = records.find((r) => r.id === msg.payload.recordId);
          if (!rec) return { ok: false, error: tr('rt.noDownloadId') };

          if (rec.target.storageKind === 'webdav' || rec.target.storageKind === 'cloud') {
            const profile = storages.find((s) => s.id === rec.target.storageId);
            const dir = (rec.target.dir || '/').replace(/\/+$/, '');
            const fallbackPath = `${dir.startsWith('/') ? dir : `/${dir}`}/${rec.actualFilename}`
              .replace(/\/{2,}/g, '/');
            const remotePath = rec.actualPath || fallbackPath;
            if (isSupportedCloudProfile(profile)) {
              const { blob, contentType } = await readCloudFile(profile, remotePath);
              const base64 = await arrayBufferToBase64(await blob.arrayBuffer());
              return {
                ok: true,
                base64,
                mime: contentType,
                size: blob.size,
                filename: rec.actualFilename,
              };
            }
            if (!profile?.webdav) return { ok: false, error: tr('rt.noRemoteStorage') };
            const { blob, contentType } = await readWebDavFile(profile.webdav, remotePath);
            const base64 = await arrayBufferToBase64(await blob.arrayBuffer());
            return {
              ok: true,
              base64,
              mime: contentType,
              size: blob.size,
              filename: rec.actualFilename,
            };
          }

          // Local Computer record:
          // 1) If user enabled "Allow access to file URLs", read the exact file directly from disk
          if (rec.actualPath && chrome.extension?.isAllowedFileSchemeAccess) {
            const allowed = await new Promise<boolean>((resolve) => {
              chrome.extension.isAllowedFileSchemeAccess((ok) => resolve(Boolean(ok)));
            });
            if (allowed) {
              try {
                const normPath = rec.actualPath.replace(/\\/g, '/');
                const fileUrl = normPath.startsWith('/')
                  ? `file://${encodeURI(normPath)}`
                  : `file:///${encodeURI(normPath)}`;
                const res = await fetch(fileUrl);
                if (res.ok) {
                  const blob = await res.blob();
                  const base64 = await arrayBufferToBase64(await blob.arrayBuffer());
                  return {
                    ok: true,
                    base64,
                    mime: blob.type || 'application/octet-stream',
                    size: blob.size,
                    filename: rec.actualFilename,
                  };
                }
              } catch {
                // fall through to HTTP source fallback
              }
            }
          }

          // 2) Seamless fallback for non-muxed HTTP(S) web media saved locally: re-fetch from sourceUrl
          const isHttpSource = /^https?:\/\//i.test(rec.sourceUrl || '');
          const isMuxedStream = /^(HLS|DASH)$/i.test(rec.format || '');
          if (isHttpSource && !isMuxedStream) {
            try {
              const fetched = await withTempRefererRules(
                [rec.sourceUrl],
                rec.sourcePageUrl || rec.sourceUrl,
                async () => {
                  const res = await fetch(rec.sourceUrl);
                  if (!res.ok) throw new Error(`HTTP ${res.status}`);
                  const blob = await res.blob();
                  const base64 = await arrayBufferToBase64(await blob.arrayBuffer());
                  return {
                    ok: true as const,
                    base64,
                    mime: blob.type || 'application/octet-stream',
                    size: blob.size,
                    filename: rec.actualFilename,
                  };
                },
              );
              return fetched;
            } catch {
              // fall through to local picker hint
            }
          }

          return {
            ok: false,
            needsLocalPicker: true,
            downloadId: rec.downloadId,
            error: tr('rt.localReadNeedsPicker'),
          };
        }
        case 'SAVU_GET_SNIFFED_MEDIA': {
          const items = getSniffedCandidatesForTab(msg.payload.tabId, msg.payload.pageTitle);
          return { ok: true, items };
        }
        case 'SAVU_GET_SNIFFED_MEDIA_FOR_SELF': {
          const tabId = sender.tab?.id;
          if (tabId === undefined) return { ok: true, items: [] };
          const items = getSniffedCandidatesForTab(tabId, msg.payload?.pageTitle || sender.tab?.title);
          return { ok: true, items };
        }
        case 'SAVU_PROBE_HLS_META': {
          const urls = Array.from(new Set((msg.payload?.urls ?? []).filter(Boolean))).slice(0, 8);
          const pageUrl = msg.payload?.pageUrl || sender.tab?.url || '';
          const results: Record<string, HlsManifestMeta> = {};
          if (urls.length === 0) return { ok: true, metas: results };
          await withTempRefererRules(urls, pageUrl, async () => {
            await Promise.all(
              urls.map(async (u) => {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 4500);
                try {
                  let res = await fetch(u, { credentials: 'omit', signal: ctrl.signal }).catch(() => null);
                  if (!res || res.status === 401 || res.status === 403) {
                    res = await fetch(u, { credentials: 'include', signal: ctrl.signal }).catch(() => null);
                  }
                  if (res?.ok) {
                    const text = await res.text();
                    if (text.includes('#EXTM3U')) {
                      const meta = parseHlsManifestMeta(text, res.url || u);
                      // For Master playlists, fetch one lightweight sub-playlist to obtain exact duration & segment count
                      if (meta.isMaster && meta.probeVariantUrl && !meta.durationSec) {
                        let subRes = await fetch(meta.probeVariantUrl, {
                          credentials: 'omit',
                          signal: ctrl.signal,
                        }).catch(() => null);
                        if (!subRes || subRes.status === 401 || subRes.status === 403) {
                          subRes = await fetch(meta.probeVariantUrl, {
                            credentials: 'include',
                            signal: ctrl.signal,
                          }).catch(() => null);
                        }
                        if (subRes?.ok) {
                          const subText = await subRes.text();
                          if (subText.includes('#EXTM3U')) {
                            const subMeta = parseHlsManifestMeta(subText, subRes.url || meta.probeVariantUrl);
                            if (subMeta.durationSec) meta.durationSec = subMeta.durationSec;
                            if (subMeta.segmentCount) meta.segmentCount = subMeta.segmentCount;
                            if (subMeta.isLive) meta.isLive = true;
                          }
                        }
                      }
                      results[u] = meta;
                    }
                  }
                } catch {
                  // ignore individual probe failures
                } finally {
                  clearTimeout(timer);
                }
              }),
            );
          });
          return { ok: true, metas: results };
        }
        case 'SAVU_REPORT_TAB_MEDIA_COUNT': {
          const tabId = sender.tab?.id;
          if (tabId !== undefined) {
            verifiedContentTabs.add(tabId);
            const prevCount = tabDomCounts.get(tabId) ?? 0;
            const nextCount = Math.max(0, Number(msg.payload?.domCount) || 0);
            tabDomCounts.set(tabId, nextCount);
            if (Array.isArray(msg.payload?.domMediaUrls)) {
              tabDomMediaUrls.set(tabId, new Set(msg.payload.domMediaUrls));
            }
            refreshTabResourceBadge(tabId);
            if (nextCount > prevCount) {
              chrome.runtime
                .sendMessage({ type: 'SAVU_TAB_MEDIA_UPDATED', payload: { tabId } })
                .catch(() => {});
            }
          }
          return { ok: true };
        }
        case 'SAVU_SYNC_TAB_BADGE_COUNT': {
          const tabId = msg.payload?.tabId;
          if (typeof tabId === 'number') {
            tabSidepanelCountOverride.set(tabId, Math.max(0, Number(msg.payload.count) || 0));
            refreshTabResourceBadge(tabId);
          }
          return { ok: true };
        }
        case 'SAVU_ENSURE_CONTENT_SCRIPT': {
          const tabId = msg.payload?.tabId;
          if (typeof tabId === 'number') {
            await ensureContentScriptOnTabIfNeeded(tabId);
          }
          return { ok: true };
        }
        case 'SAVU_OPEN_RECORD_LOCATION': {
          const records = await getRecords();
          const rec = records.find((r) => r.id === msg.payload.recordId);
          if (rec?.downloadId !== undefined) {
            const items = await new Promise<chrome.downloads.DownloadItem[]>((resolve) => {
              chrome.downloads.search({ id: rec.downloadId }, (list) => resolve(list || []));
            });
            if (items[0]?.exists) {
              chrome.downloads.show(rec.downloadId);
            } else {
              chrome.downloads.showDefaultFolder();
            }
            return { ok: true };
          }
          return { ok: false, error: tr('rt.noDownloadId') };
        }
        case 'SAVU_DRAG_CANDIDATE_START': {
          lastDraggedWebImage = {
            candidate: msg.payload.candidate,
            pageUrl: msg.payload.pageUrl,
            pageTitle: msg.payload.pageTitle,
            tabId: sender.tab?.id,
            ts: Date.now(),
          };
          return { ok: true };
        }
        case 'SAVU_GET_DRAG_CANDIDATE': {
          if (lastDraggedWebImage && Date.now() - lastDraggedWebImage.ts < 60_000) {
            return { ok: true, item: lastDraggedWebImage };
          }
          return { ok: true, item: null };
        }
        case 'SAVU_UPLOAD_DROPPED_FILE': {
          const record = await handleUploadDroppedLocalFile(msg.payload);
          return { ok: record.status === 'completed', record };
        }
        case 'SAVU_SIDEBAR_DRAG_START': {
          const payload = msg.payload;
          activeSidebarDrag = {
            ...payload,
            ts: Date.now(),
            prefetchPromise: readRemoteFileBase64(payload.storageId, payload.path).catch((err) => ({
              ok: false,
              error: err instanceof Error ? err.message : String(err),
            })),
          };
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (activeTab?.id) {
            await ensureContentScriptForTab(activeTab.id).catch(() => {});
            chrome.tabs
              .sendMessage(activeTab.id, {
                type: 'SAVU_SIDEBAR_DRAG_START',
                payload,
              })
              .catch(() => {});
          }
          return { ok: true };
        }
        case 'SAVU_SIDEBAR_DRAG_END': {
          const currentTs = activeSidebarDrag?.ts;
          // Give drop handler in content script a brief 2s window to consume before clearing
          setTimeout(() => {
            if (activeSidebarDrag?.ts === currentTs) {
              activeSidebarDrag = null;
            }
          }, 2000);
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (activeTab?.id) {
            chrome.tabs
              .sendMessage(activeTab.id, { type: 'SAVU_SIDEBAR_DRAG_END' })
              .catch(() => {});
          }
          return { ok: true };
        }
        case 'SAVU_CONSUME_SIDEBAR_DRAG': {
          const drag = activeSidebarDrag;
          if (!drag || Date.now() - drag.ts > 60_000) {
            return { ok: false, error: 'Drag session expired' };
          }
          activeSidebarDrag = null;
          const fetched = drag.prefetchPromise
            ? await drag.prefetchPromise
            : await readRemoteFileBase64(drag.storageId, drag.path);
          if (!fetched.ok || !fetched.base64) {
            return { ok: false, error: fetched.error || 'Failed to read remote file' };
          }
          return {
            ok: true,
            file: {
              name: drag.name,
              mime: fetched.mime || drag.mime || 'application/octet-stream',
              base64: fetched.base64,
            },
            storageName: drag.storageName,
          };
        }
        default:
          return { ok: false, error: tr('rt.unknownMessage') };
      }
    };

    run()
      .then(sendResponse)
      .catch((err) =>
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) }),
      );
    return true;
  });
});
