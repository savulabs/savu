import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FolderOpen, History, Image as ImageIcon, Settings as SettingsIcon } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import {
  extractOriginalUrlStem,
  formatMediaFilename,
  normalizeMediaUrl,
} from '../../lib/filename';
import { getStorageDisplayName, resolveLocale, setActiveRuntimeLocale, t } from '../../lib/i18n';
import {
  DEFAULT_SETTINGS,
  getFavorites,
  getRecords,
  getSettings,
  getStorages,
} from '../../lib/storage';
import type {
  FavoriteFolder,
  ImageConvertMode,
  MediaCandidate,
  MediaKind,
  SaveProgressInfo,
  SaveRecord,
  SavuSettings,
  ScreenshotMode,
  StorageProfile,
} from '../../lib/types';
import { CollectTab, type TargetOption } from './components/CollectTab';
import { LightboxModal } from './components/LightboxModal';
import { RecordsTab } from './components/RecordsTab';
import { RemoteFilesTab } from './components/RemoteFilesTab';
import { TransferProgressBar } from './components/TransferProgressBar';

type TabKey = 'collect' | 'files' | 'records';

export default function App() {
  const [tab, setTab] = useState<TabKey>('collect');
  const [storages, setStorages] = useState<StorageProfile[]>([]);
  const [favorites, setFavorites] = useState<FavoriteFolder[]>([]);
  const [records, setRecords] = useState<SaveRecord[]>([]);
  const [settings, setSettings] = useState<SavuSettings>(DEFAULT_SETTINGS);
  const [progressMap, setProgressMap] = useState<Record<string, SaveProgressInfo>>({});
  const [toast, setToast] = useState<string | null>(null);

  // Collect tab state
  const [pageUrl, setPageUrl] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [candidates, setCandidates] = useState<MediaCandidate[]>([]);
  const [scanning, setScanning] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [includeSmall, setIncludeSmall] = useState(false);
  const [skipSavedOnSelectAll, setSkipSavedOnSelectAll] = useState(true);
  const [kindFilter, setKindFilter] = useState<'all' | Exclude<MediaKind, 'html'>>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lastClickIdx, setLastClickIdx] = useState<number | null>(null);
  const [selectedTargetKey, setSelectedTargetKey] = useState('');
  const [batchConvert, setBatchConvert] = useState<ImageConvertMode>('original');
  const [savingBatch, setSavingBatch] = useState(false);

  // Audio preview & Lightbox
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeTabIdRef = useRef<number | null>(null);
  const activeTabUrlRef = useRef<string>('');
  const currentWindowIdRef = useRef<number | null>(null);
  const scanSeqRef = useRef(0);
  const [appendedCount, setAppendedCount] = useState(0);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const locale = useMemo(() => resolveLocale(settings.language), [settings.language]);
  useEffect(() => {
    setActiveRuntimeLocale(locale);
    document.documentElement.lang = locale;
    document.title = t(locale, 'sidepanel.pageTitle');
  }, [locale]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3000);
  }, []);

  const hydrate = useCallback(async () => {
    const [st, fav, rec, set] = await Promise.all([
      getStorages(),
      getFavorites(),
      getRecords(),
      getSettings(),
    ]);
    setStorages(st);
    setFavorites(fav);
    setRecords(rec);
    setSettings(set);
    setBatchConvert(set.imageConvertMode);
  }, []);

  const savedByUrl = useMemo(() => {
    const map = new Map<string, SaveRecord[]>();
    for (const r of records) {
      if (r.status !== 'completed') continue;
      const key = r.normalizedSourceUrl || normalizeMediaUrl(r.sourceUrl);
      const arr = map.get(key) ?? [];
      arr.push(r);
      map.set(key, arr);
    }
    return map;
  }, [records]);

  const targetOptions = useMemo<TargetOption[]>(() => {
    const opts: TargetOption[] = [];
    const seen = new Set<string>();
    const def = storages.find((s) => s.isDefault);
    if (def && !def.readOnly) {
      const key = `${def.id}::${def.defaultDir}`;
      const name = getStorageDisplayName(def, locale);
      seen.add(key);
      opts.push({
        key,
        label: t(locale, 'collect.defaultTargetPrefix', { name, dir: def.defaultDir || '/' }),
        target: {
          storageId: def.id,
          storageName: name,
          storageKind: def.kind,
          storageBrand: def.brand,
          dir: def.defaultDir,
        },
      });
    }
    for (const fav of favorites) {
      const st = storages.find((s) => s.id === fav.storageId);
      if (!st || st.readOnly) continue;
      const key = `${st.id}::${fav.dir}`;
      if (seen.has(key)) continue;
      const name = getStorageDisplayName(st, locale);
      seen.add(key);
      opts.push({
        key,
        label: `★ ${fav.label} (${name})`,
        target: {
          storageId: st.id,
          storageName: name,
          storageKind: st.kind,
          storageBrand: st.brand,
          dir: fav.dir,
          favoriteLabel: fav.label,
        },
      });
    }
    for (const st of storages) {
      if (st.readOnly) continue;
      const key = `${st.id}::${st.defaultDir}`;
      if (seen.has(key)) continue;
      const name = getStorageDisplayName(st, locale);
      seen.add(key);
      opts.push({
        key,
        label: `${name} · ${st.defaultDir || '/'}`,
        target: {
          storageId: st.id,
          storageName: name,
          storageKind: st.kind,
          storageBrand: st.brand,
          dir: st.defaultDir,
        },
      });
    }
    return opts;
  }, [storages, favorites, locale]);

  const currentTargetOpt = useMemo(
    () => targetOptions.find((o) => o.key === selectedTargetKey) ?? targetOptions[0],
    [targetOptions, selectedTargetKey],
  );

  useEffect(() => {
    if (!selectedTargetKey && targetOptions.length > 0) {
      setSelectedTargetKey(targetOptions[0].key);
    }
  }, [targetOptions, selectedTargetKey]);

  const scanActiveTab = useCallback(
    async (withSmall = includeSmall, mode: 'replace' | 'append' = 'replace') => {
      const seq = ++scanSeqRef.current;
      const withTimeout = <T,>(promise: Promise<T>, ms = 4000): Promise<T | null> =>
        Promise.race([
          promise.catch(() => null),
          new Promise<null>((resolve) => window.setTimeout(() => resolve(null), ms)),
        ]);
      const stripHash = (rawUrl: string): string => {
        try {
          const u = new URL(rawUrl);
          u.hash = '';
          return u.toString();
        } catch {
          return rawUrl.split('#')[0] || rawUrl;
        }
      };

      if (mode === 'replace') setScanning(true);
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (seq !== scanSeqRef.current) return;
        if (!activeTab?.id) {
          if (mode === 'replace') setCandidates([]);
          activeTabIdRef.current = null;
          activeTabUrlRef.current = '';
          return;
        }
        if (typeof activeTab.windowId === 'number') {
          currentWindowIdRef.current = activeTab.windowId;
        }
        const nextUrlKey = stripHash(activeTab.url || '');
        const prevUrlKey = stripHash(activeTabUrlRef.current || '');
        const tabChanged =
          activeTabIdRef.current !== null &&
          (activeTabIdRef.current !== activeTab.id ||
            (Boolean(nextUrlKey) && Boolean(prevUrlKey) && prevUrlKey !== nextUrlKey));
        activeTabIdRef.current = activeTab.id;
        activeTabUrlRef.current = activeTab.url || '';

        if (mode === 'replace' && tabChanged) {
          setSelectedIds(new Set());
          setLastClickIdx(null);
          setLightboxIdx(null);
          setAppendedCount(0);
          audioRef.current?.pause();
          setPlayingAudioId(null);
        }

        const queryDom = () =>
          withTimeout(
            chrome.tabs.sendMessage(activeTab.id!, {
              type: 'SAVU_SCAN_PAGE',
              payload: { includeSmall: withSmall },
            }),
          );

        let [domRes, sniffRes] = await Promise.all([
          queryDom(),
          withTimeout(
            chrome.runtime.sendMessage({
              type: 'SAVU_GET_SNIFFED_MEDIA',
              payload: { tabId: activeTab.id, pageTitle: activeTab.title || '' },
            }),
          ),
        ]);
        if (seq !== scanSeqRef.current) return;

        // Recover gracefully when side panel opens on a pre-existing HTTP(S) tab whose content script was not injected yet
        if (!domRes?.ok && activeTab.url && /^https?:\/\//i.test(activeTab.url)) {
          await withTimeout(
            chrome.runtime.sendMessage({
              type: 'SAVU_ENSURE_CONTENT_SCRIPT',
              payload: { tabId: activeTab.id },
            }),
            2500,
          );
          if (seq !== scanSeqRef.current) return;
          domRes = await queryDom();
          if (seq !== scanSeqRef.current) return;
        }

        const merged = new Map<string, MediaCandidate>();
        const sniffedItems = (sniffRes?.ok ? sniffRes.items : []) as MediaCandidate[];
        const domItems = (domRes?.ok ? domRes.items : []) as MediaCandidate[];
        const pagePoster = (domRes?.pagePoster as string | undefined) || undefined;
        const pageContext = domRes?.pageContext as
          | { title?: string; author?: string; titleIsPageFallback?: boolean }
          | undefined;
        const resolvedPageUrl = (domRes?.pageUrl as string | undefined) || activeTab.url || '';
        const resolvedPageTitle = (domRes?.pageTitle as string | undefined) || activeTab.title || '';

        for (const item of domItems) {
          const enriched =
            item.kind === 'video' && !item.previewUrl && item.requiresMux && pagePoster
              ? { ...item, previewUrl: pagePoster }
              : item;
          merged.set(normalizeMediaUrl(item.url), enriched);
        }
        for (const item of sniffedItems) {
          const key = normalizeMediaUrl(item.url);
          if (!merged.has(key)) {
            const origStem = item.originalNameHint || extractOriginalUrlStem(item.url);
            const extMatch = item.filename.match(/\.([a-z0-9]{2,5})$/i);
            const ext = extMatch ? extMatch[1].toLowerCase() : item.kind === 'audio' ? 'mp3' : 'mp4';
            const titleHint = pageContext?.title || item.titleHint;
            const authorHint = pageContext?.author || item.authorHint;
            const formattedName = formatMediaFilename(
              {
                url: item.url,
                kind: item.kind,
                ext,
                titleHint,
                authorHint,
                pageUrl: resolvedPageUrl,
                pageTitle: resolvedPageTitle,
                originalNameHint: origStem,
                resolution: item.height ? `${item.height}P` : undefined,
                titleIsPageFallback: pageContext?.titleIsPageFallback,
              },
              settings,
            );
            const enriched: MediaCandidate = {
              ...item,
              filename: formattedName,
              titleHint,
              authorHint,
              originalNameHint: origStem || undefined,
              previewUrl:
                item.kind === 'video' &&
                !item.previewUrl &&
                (item.requiresMux || item.format === 'HLS') &&
                pagePoster
                  ? pagePoster
                  : item.previewUrl,
            };
            merged.set(key, enriched);
          }
        }

        const list = Array.from(merged.values());
        setPageUrl(domRes?.pageUrl || activeTab.url || '');
        setPageTitle(domRes?.pageTitle || activeTab.title || '');

        if (mode === 'append') {
          setCandidates((prev) => {
            const existingKeys = new Set(prev.map((p) => normalizeMediaUrl(p.url)));
            const fresh = list.filter((it) => !existingKeys.has(normalizeMediaUrl(it.url)));
            if (fresh.length === 0) return prev;
            setAppendedCount((c) => c + fresh.length);
            return [...prev, ...fresh];
          });
        } else {
          setAppendedCount(0);
          setCandidates(list);
          // Prune stale IDs if the same page re-scanned with updated URLs so ghost selections never accumulate
          const validIds = new Set(list.map((it) => it.id));
          setSelectedIds((prev) => {
            if (prev.size === 0) return prev;
            let changed = false;
            const next = new Set<string>();
            for (const id of prev) {
              if (validIds.has(id)) next.add(id);
              else changed = true;
            }
            return changed ? next : prev;
          });
          if (!domRes?.ok && list.length === 0) {
            notify(t(locale, 'collect.cannotScan'));
          }
        }
      } catch {
        if (seq === scanSeqRef.current && mode === 'replace') {
          setCandidates([]);
          notify(t(locale, 'collect.cannotScan'));
        }
      } finally {
        if (seq === scanSeqRef.current && mode === 'replace') {
          setScanning(false);
        }
      }
    },
    [includeSmall, locale, notify],
  );

  useEffect(() => {
    const tabId = activeTabIdRef.current;
    if (tabId === null) return;
    chrome.runtime
      .sendMessage({
        type: 'SAVU_SYNC_TAB_BADGE_COUNT',
        payload: { tabId, count: candidates.length },
      })
      .catch(() => {});
  }, [candidates.length]);

  useEffect(() => {
    hydrate();
    scanActiveTab(undefined, 'replace');
    chrome.runtime
      .sendMessage({ type: 'SAVU_GET_ACTIVE_PROGRESS' })
      .then((res) => {
        if (res?.ok && Array.isArray(res.items)) {
          const initial: Record<string, SaveProgressInfo> = {};
          for (const item of res.items as SaveProgressInfo[]) {
            initial[item.recordId] = item;
          }
          setProgressMap(initial);
        }
      })
      .catch(() => {});

    let tabSwitchTimer: number | null = null;
    let appendTimer: number | null = null;
    const scheduleReplaceScan = (delayMs = 260) => {
      if (tabSwitchTimer) window.clearTimeout(tabSwitchTimer);
      tabSwitchTimer = window.setTimeout(() => {
        scanActiveTab(undefined, 'replace');
      }, delayMs);
    };
    const scheduleAppendScan = (delayMs = 500) => {
      if (appendTimer) window.clearTimeout(appendTimer);
      appendTimer = window.setTimeout(() => {
        scanActiveTab(undefined, 'append');
      }, delayMs);
    };

    const onTabActivated = (activeInfo: chrome.tabs.OnActivatedInfo) => {
      if (
        currentWindowIdRef.current !== null &&
        activeInfo.windowId !== currentWindowIdRef.current
      ) {
        return;
      }
      scheduleReplaceScan(200);
    };
    const onTabUpdated = (tabId: number, changeInfo: chrome.tabs.OnUpdatedInfo) => {
      if (tabId !== activeTabIdRef.current) return;
      if (changeInfo.status === 'complete' || changeInfo.url) {
        scheduleReplaceScan(300);
      }
    };

    const onChanged = () => hydrate();
    const onMessage = (msg: { type?: string; payload?: unknown }) => {
      if (msg?.type === 'SAVU_TAB_MEDIA_UPDATED') {
        const tabId = (msg.payload as { tabId?: number } | undefined)?.tabId;
        if (tabId !== undefined && tabId === activeTabIdRef.current) {
          scheduleAppendScan(550);
        }
        return;
      }
      if (msg?.type !== 'SAVU_PROGRESS_UPDATE' || !msg.payload) return;
      const info = msg.payload as SaveProgressInfo;
      setProgressMap((prev) => ({ ...prev, [info.recordId]: info }));
      if (info.stage === 'completed' || info.stage === 'failed' || info.stage === 'cancelled') {
        hydrate();
        window.setTimeout(() => {
          setProgressMap((prev) => {
            const next = { ...prev };
            delete next[info.recordId];
            return next;
          });
        }, 2200);
      }
    };
    chrome.storage.onChanged.addListener(onChanged);
    chrome.runtime.onMessage.addListener(onMessage);
    chrome.tabs?.onActivated?.addListener(onTabActivated);
    chrome.tabs?.onUpdated?.addListener(onTabUpdated);
    return () => {
      if (tabSwitchTimer) window.clearTimeout(tabSwitchTimer);
      if (appendTimer) window.clearTimeout(appendTimer);
      chrome.storage.onChanged.removeListener(onChanged);
      chrome.runtime.onMessage.removeListener(onMessage);
      chrome.tabs?.onActivated?.removeListener(onTabActivated);
      chrome.tabs?.onUpdated?.removeListener(onTabUpdated);
      audioRef.current?.pause();
    };
  }, [hydrate, scanActiveTab]);

  const visibleCandidates = useMemo(
    () => (kindFilter === 'all' ? candidates : candidates.filter((c) => c.kind === kindFilter)),
    [candidates, kindFilter],
  );

  const toggleAudioPreview = (item: MediaCandidate) => {
    if (playingAudioId === item.id) {
      audioRef.current?.pause();
      setPlayingAudioId(null);
      return;
    }
    audioRef.current?.pause();
    const el = new Audio(item.url);
    el.onended = () => setPlayingAudioId(null);
    el.onerror = () => {
      setPlayingAudioId(null);
      notify(t(locale, 'collect.audioAuthFallback'));
    };
    el.play().catch(() => {});
    audioRef.current = el;
    setPlayingAudioId(item.id);
  };

  const toggleSelect = (e: React.MouseEvent, id: string, idx: number) => {
    const isShift = e.shiftKey;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (isShift && lastClickIdx !== null) {
        const [a, b] = [Math.min(lastClickIdx, idx), Math.max(lastClickIdx, idx)];
        for (let i = a; i <= b; i++) {
          const item = visibleCandidates[i];
          if (item) next.add(item.id);
        }
      } else if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setLastClickIdx(idx);
  };

  const handleSelectAll = () => {
    const targetStorageId = currentTargetOpt?.target.storageId;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const item of visibleCandidates) {
        const saved = savedByUrl.get(normalizeMediaUrl(item.url)) ?? [];
        const savedHere = Boolean(
          targetStorageId && saved.some((r) => r.target.storageId === targetStorageId),
        );
        if (!skipSavedOnSelectAll || !savedHere) next.add(item.id);
      }
      return next;
    });
  };

  const handleLoadMore = async () => {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!activeTab?.id) return;
    if (loadingMore) {
      await chrome.tabs.sendMessage(activeTab.id, { type: 'SAVU_LOAD_MORE_STOP' }).catch(() => {});
      setLoadingMore(false);
      return;
    }
    setLoadingMore(true);
    try {
      await chrome.tabs.sendMessage(activeTab.id, { type: 'SAVU_LOAD_MORE_START' });
      await scanActiveTab();
    } catch {
      notify(t(locale, 'collect.loadMoreFail'));
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSaveCurrentHtml = async () => {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!activeTab?.id || !activeTab.url) return;
    try {
      const snap = await chrome.tabs.sendMessage(activeTab.id, {
        type: 'SAVU_CAPTURE_HTML_SNAPSHOT',
      });
      if (!snap?.ok || !snap.htmlContent) {
        notify(t(locale, 'collect.htmlFailCapture'));
        return;
      }
      const res = await chrome.runtime.sendMessage({
        type: 'SAVU_SAVE_HTML',
        payload: {
          htmlContent: snap.htmlContent,
          filename: snap.filename,
          pageUrl: activeTab.url,
          pageTitle: activeTab.title || '',
          target: currentTargetOpt?.target,
          entryPoint: 'batch',
        },
      });
      if (res?.ok) {
        notify(t(locale, 'collect.htmlSaved', { filename: res.record.actualFilename }));
        await hydrate();
      } else {
        notify(
          t(locale, 'collect.htmlFail', {
            error: res?.record?.errorMessage || res?.error || t(locale, 'common.unknownError'),
          }),
        );
      }
    } catch {
      notify(t(locale, 'collect.htmlReadFail'));
    }
  };

  const handleCaptureScreenshot = async (mode: ScreenshotMode) => {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!activeTab?.id) return;
    const res = await chrome.runtime
      .sendMessage({
        type: 'SAVU_CAPTURE_SCREENSHOT',
        payload: {
          mode,
          tabId: activeTab.id,
          target: currentTargetOpt?.target,
        },
      })
      .catch(() => null);
    if (!res?.ok) {
      notify(t(locale, 'shot.saveFailed', { error: res?.error || t(locale, 'common.unknownError') }));
    } else if (mode !== 'region') {
      notify(
        t(locale, 'shot.savedToast', {
          storage: res.record?.target?.storageName || currentTargetOpt?.target.storageName || '',
        }),
      );
      await hydrate();
    }
  };

  const handleBatchSave = async () => {
    if (!currentTargetOpt) {
      notify(t(locale, 'collect.noWritableTarget'));
      return;
    }
    const items = candidates.filter((c) => selectedIds.has(c.id));
    if (items.length === 0) return;

    setSavingBatch(true);
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'SAVU_SAVE_BATCH',
        payload: {
          items,
          target: currentTargetOpt.target,
          pageUrl,
          pageTitle,
          convertMode: batchConvert,
        },
      });
      const okCount = (res?.results ?? []).filter((r: SaveRecord) => r.status === 'completed').length;
      const failCount = items.length - okCount;
      setSelectedIds(new Set());
      if (res?.zipped && okCount > 0) {
        notify(t(locale, 'collect.batchZipped', { count: okCount }));
      } else {
        notify(
          failCount > 0
            ? t(locale, 'collect.batchDonePartial', { ok: okCount, fail: failCount })
            : t(locale, 'collect.batchDoneAll', {
                ok: okCount,
                storage: currentTargetOpt.target.storageName,
              }),
        );
      }
      await hydrate();
    } finally {
      setSavingBatch(false);
    }
  };

  const openDashboard = useCallback(
    async (section?: 'storage' | 'favorites' | 'preferences' | 'sites') => {
      const baseUrl = chrome.runtime.getURL('options.html');
      const targetUrl = section ? `${baseUrl}#${section}` : baseUrl;
      try {
        const tabs = await chrome.tabs.query({ url: `${baseUrl}*` });
        const existing = tabs[0];
        if (existing?.id !== undefined) {
          await chrome.tabs.update(existing.id, { url: targetUrl, active: true });
          if (existing.windowId !== undefined) {
            await chrome.windows.update(existing.windowId, { focused: true }).catch(() => {});
          }
          return;
        }
      } catch {
        // fall through to create new tab
      }
      await chrome.tabs.create({ url: targetUrl }).catch(() => {});
    },
    [],
  );

  const handleCancelTask = useCallback((recordId: string) => {
    chrome.runtime
      .sendMessage({ type: 'SAVU_CANCEL_TASK', payload: { recordId } })
      .catch(() => {});
  }, []);

  const willPackZip =
    settings.localBatchZipEnabled &&
    currentTargetOpt?.target.storageKind === 'local' &&
    selectedIds.size >= settings.localBatchZipThreshold;

  const defaultStorage = storages.find((s) => s.isDefault);
  const lightboxItem = lightboxIdx !== null ? visibleCandidates[lightboxIdx] : null;
  const activeTransfers = useMemo(
    () => Object.values(progressMap).sort((a, b) => b.updatedAt - a.updatedAt),
    [progressMap],
  );

  return (
    <div className="flex h-screen flex-col bg-[#f8faf8] text-[#17251f]">
      <header className="flex-none border-b border-[#cbd8d0] bg-white px-3 pt-2.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex flex-none items-center gap-2 text-[15px] font-bold">
            <img src="/icon/32.png" alt="Savu" className="h-6 w-6 rounded-md shadow-xs" />
            <span>Savu</span>
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            {defaultStorage && (
              <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-[#4d5e56]">
                <BrandLogo brand={defaultStorage.brand} size="sm" />
                <span className="truncate">
                  {getStorageDisplayName(defaultStorage, locale)} · {defaultStorage.defaultDir || '/'}
                </span>
              </span>
            )}
            <button
              type="button"
              title={t(locale, 'filesTab.openDashboardTooltip')}
              onClick={() => openDashboard('storage')}
              className="grid h-7 w-7 flex-none place-items-center rounded-md border border-[#cbd8d0] bg-[#f8faf8] text-[#4d5e56] hover:border-[#176249] hover:bg-[#e3eee8] hover:text-[#176249]"
            >
              <SettingsIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <nav className="grid grid-cols-3 gap-1">
          {(
            [
              ['collect', t(locale, 'tab.collect'), ImageIcon],
              ['files', t(locale, 'tab.files'), FolderOpen],
              ['records', t(locale, 'tab.records', { count: records.length }), History],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center justify-center gap-1 border-b-2 py-2 text-xs font-semibold transition ${
                tab === key
                  ? 'border-[#176249] text-[#176249]'
                  : 'border-transparent text-[#4d5e56] hover:text-[#17251f]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>
      </header>

      <TransferProgressBar
        transfers={activeTransfers}
        locale={locale}
        onCancel={handleCancelTask}
      />

      {tab === 'collect' && (
        <CollectTab
          locale={locale}
          candidates={candidates}
          visibleCandidates={visibleCandidates}
          scanning={scanning}
          loadingMore={loadingMore}
          includeSmall={includeSmall}
          skipSavedOnSelectAll={skipSavedOnSelectAll}
          kindFilter={kindFilter}
          selectedIds={selectedIds}
          savedByUrl={savedByUrl}
          playingAudioId={playingAudioId}
          targetOptions={targetOptions}
          selectedTargetKey={selectedTargetKey}
          currentTargetOpt={currentTargetOpt}
          batchConvert={batchConvert}
          savingBatch={savingBatch}
          willPackZip={willPackZip}
          appendedCount={appendedCount}
          onDismissAppended={() => setAppendedCount(0)}
          onRefresh={() => scanActiveTab(undefined, 'replace')}
          onLoadMore={handleLoadMore}
          onSaveHtml={handleSaveCurrentHtml}
          onCaptureScreenshot={handleCaptureScreenshot}
          onKindFilterChange={setKindFilter}
          onSkipSavedChange={setSkipSavedOnSelectAll}
          onIncludeSmallChange={(v) => {
            setIncludeSmall(v);
            scanActiveTab(v);
          }}
          onToggleSelect={toggleSelect}
          onToggleAudioPreview={toggleAudioPreview}
          onOpenLightbox={setLightboxIdx}
          onBatchConvertChange={setBatchConvert}
          onSelectAll={handleSelectAll}
          onClearSelection={() => setSelectedIds(new Set())}
          onTargetChange={setSelectedTargetKey}
          onBatchSave={handleBatchSave}
          onOpenDashboard={() => openDashboard('storage')}
        />
      )}

      {tab === 'files' && (
        <RemoteFilesTab
          locale={locale}
          storages={storages}
          onHydrate={hydrate}
          onOpenDashboard={openDashboard}
          onNotify={notify}
        />
      )}

      {tab === 'records' && (
        <RecordsTab
          locale={locale}
          records={records}
          storages={storages}
          progressMap={progressMap}
          onHydrate={hydrate}
          onNotify={notify}
          onCancel={handleCancelTask}
        />
      )}

      {lightboxItem && lightboxIdx !== null && (
        <LightboxModal
          item={lightboxItem}
          index={lightboxIdx}
          total={visibleCandidates.length}
          selected={selectedIds.has(lightboxItem.id)}
          locale={locale}
          onClose={() => setLightboxIdx(null)}
          onPrev={() =>
            setLightboxIdx((lightboxIdx - 1 + visibleCandidates.length) % visibleCandidates.length)
          }
          onNext={() => setLightboxIdx((lightboxIdx + 1) % visibleCandidates.length)}
          onToggleSelect={() => {
            const next = new Set(selectedIds);
            if (next.has(lightboxItem.id)) next.delete(lightboxItem.id);
            else next.add(lightboxItem.id);
            setSelectedIds(next);
          }}
        />
      )}

      {toast && (
        <div className="pointer-events-none fixed right-3 bottom-14 left-3 z-50 rounded-lg bg-[#17251f] px-3 py-2 text-center text-xs text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
