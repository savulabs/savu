import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  asyncDataLoaderFeature,
  hotkeysCoreFeature,
  selectionFeature,
} from '@headless-tree/core';
import { useTree } from '@headless-tree/react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  File as FileIcon,
  Folder,
  FolderOpen,
  FolderPlus,
  GripVertical,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { formatBytes, isIgnoredRemoteEntry, isPreviewableImageFile } from '../lib/filename';
import { t } from '../lib/i18n';
import type { ResolvedLocale, WebDavEntry } from '../lib/types';

const THUMB_MAX_BYTES = 4 * 1024 * 1024;
const THUMB_CACHE_LIMIT = 80;
const remoteThumbCache = new Map<string, string>();
let activeThumbLoads = 0;
const thumbQueue: Array<() => void> = [];

function runThumbTask<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const start = () => {
      activeThumbLoads++;
      fn()
        .then(resolve, reject)
        .finally(() => {
          activeThumbLoads = Math.max(0, activeThumbLoads - 1);
          const next = thumbQueue.shift();
          if (next) next();
        });
    };
    if (activeThumbLoads < 3) start();
    else thumbQueue.push(start);
  });
}

function RemoteImageThumb({
  storageId,
  path,
  name,
  size,
}: {
  storageId?: string;
  path: string;
  name: string;
  size?: number;
}) {
  const cacheKey = storageId ? `${storageId}::${path}` : '';
  const [src, setSrc] = useState<string | null>(() =>
    cacheKey ? remoteThumbCache.get(cacheKey) ?? null : null,
  );
  const [failed, setFailed] = useState(false);
  const hostRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!storageId || !cacheKey || src || failed) return;
    if (size !== undefined && size > THUMB_MAX_BYTES) return;
    const el = hostRef.current;
    if (!el) return;

    let cancelled = false;
    const loadThumb = () => {
      const cached = remoteThumbCache.get(cacheKey);
      if (cached) {
        if (!cancelled) setSrc(cached);
        return;
      }
      runThumbTask(async () => {
        if (cancelled) return;
        const res = await chrome.runtime
          .sendMessage({
            type: 'SAVU_WEBDAV_READ_FILE',
            payload: { storageId, path },
          })
          .catch(() => null);
        if (cancelled) return;
        if (res?.ok && res.base64) {
          const dataUrl = `data:${res.mime || 'image/png'};base64,${res.base64}`;
          if (remoteThumbCache.size >= THUMB_CACHE_LIMIT) {
            const firstKey = remoteThumbCache.keys().next().value;
            if (firstKey) remoteThumbCache.delete(firstKey);
          }
          remoteThumbCache.set(cacheKey, dataUrl);
          setSrc(dataUrl);
        } else {
          setFailed(true);
        }
      }).catch(() => {
        if (!cancelled) setFailed(true);
      });
    };

    if (typeof IntersectionObserver === 'undefined') {
      loadThumb();
      return () => {
        cancelled = true;
      };
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          loadThumb();
        }
      },
      { rootMargin: '80px' },
    );
    obs.observe(el);
    return () => {
      cancelled = true;
      obs.disconnect();
    };
  }, [storageId, cacheKey, path, size, src, failed]);

  return (
    <span
      ref={hostRef}
      className="grid h-6 w-6 flex-none place-items-center overflow-hidden rounded border border-[#d5e2db] bg-[#eef5f1]"
    >
      {src ? (
        <img src={src} alt={name} className="h-full w-full object-cover" draggable={false} />
      ) : (
        <ImageIcon className="h-3.5 w-3.5 text-[#176249]/70" />
      )}
    </span>
  );
}

export interface FolderTreeSource {
  storageId?: string;
  baseUrl?: string;
  username?: string;
  password?: string;
}

interface FolderNodeData {
  name: string;
  path: string;
  isDir: boolean;
  size?: number;
  contentType?: string;
}

interface FolderTreeProps {
  source: FolderTreeSource;
  selectedPath: string;
  onSelectPath: (path: string) => void;
  locale: ResolvedLocale;
  mode?: 'folders' | 'files';
  allowCreateFolder?: boolean;
  onDeliverFile?: (entry: WebDavEntry) => void | Promise<void>;
  /** Called when user drops a webpage image or local OS file onto a folder row */
  onDropIntoFolder?: (folderPath: string, dataTransfer: DataTransfer) => void | Promise<void>;
  /** Called when user starts dragging a remote file out of the tree (e.g. onto a webpage) */
  onFileDragStart?: (entry: WebDavEntry, e: React.DragEvent) => void;
  /** Called when remote file drag ends */
  onFileDragEnd?: () => void;
  /** Optional counter increment to refresh a folder after drop upload */
  refreshFolderSignal?: { path: string; seq: number } | null;
  onNotify?: (msg: string) => void;
  maxHeightClass?: string;
}

function normalizePath(p: string): string {
  const segs = (p || '')
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
  return segs.length ? `/${segs.join('/')}` : '/';
}

function getAncestorPaths(path: string): string[] {
  const norm = normalizePath(path);
  if (norm === '/') return ['/'];
  const parts = norm.slice(1).split('/');
  const out: string[] = ['/'];
  let acc = '';
  for (const part of parts) {
    acc += `/${part}`;
    out.push(acc);
  }
  return out;
}

function FolderTreeInner({
  source,
  selectedPath,
  onSelectPath,
  locale,
  mode = 'folders',
  allowCreateFolder = true,
  onDeliverFile,
  onDropIntoFolder,
  onFileDragStart,
  onFileDragEnd,
  refreshFolderSignal,
  onNotify,
  maxHeightClass = 'max-h-[300px]',
}: FolderTreeProps) {
  const normalizedSelected = normalizePath(selectedPath);
  const [filterText, setFilterText] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [rootLoaded, setRootLoaded] = useState(false);
  const [rootEmpty, setRootEmpty] = useState(false);
  const [dragOverPath, setDragOverPath] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const autoExpandTimerRef = useRef<number | null>(null);
  const internalDragActiveRef = useRef(false);

  const sourceRef = useRef(source);
  sourceRef.current = source;

  const nodeCacheRef = useRef<Map<string, FolderNodeData>>(
    new Map([['/', { name: '/', path: '/', isDir: true }]]),
  );

  const fetchChildren = useCallback(
    async (dirPath: string): Promise<Array<{ id: string; data: FolderNodeData }>> => {
      const cleanDir = normalizePath(dirPath);
      const src = sourceRef.current;
      let res: { ok?: boolean; entries?: WebDavEntry[]; error?: string } | undefined;
      try {
        res = await chrome.runtime.sendMessage({
          type: 'SAVU_WEBDAV_LIST',
          payload: {
            storageId: src.storageId,
            baseUrl: src.baseUrl,
            username: src.username,
            password: src.password,
            dir: cleanDir,
          },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : t(locale, 'rt.webdavTestDisconnected');
        if (cleanDir === '/') {
          setLoadError(msg);
          setRootLoaded(true);
        } else {
          onNotify?.(msg);
        }
        return [];
      }
      if (!res?.ok) {
        const msg = res?.error || t(locale, 'common.unknownError');
        if (cleanDir === '/') {
          setLoadError(msg);
          setRootLoaded(true);
        } else {
          onNotify?.(msg);
        }
        return [];
      }
      if (cleanDir === '/') {
        setLoadError(null);
        setRootLoaded(true);
      }
      const entries = ((res.entries || []) as WebDavEntry[]).filter(
        (e) => !isIgnoredRemoteEntry(e.name),
      );
      const filtered = mode === 'folders' ? entries.filter((e) => e.isDir) : entries;
      if (cleanDir === '/') {
        setRootEmpty(filtered.length === 0);
      }
      return filtered.map((entry) => {
        const p = normalizePath(entry.path);
        const data: FolderNodeData = {
          name: entry.name,
          path: p,
          isDir: entry.isDir,
          size: entry.size,
          contentType: entry.contentType,
        };
        nodeCacheRef.current.set(p, data);
        return { id: p, data };
      });
    },
    [locale, mode, onNotify],
  );

  const initialExpanded = useMemo(() => {
    const ancestors = getAncestorPaths(normalizedSelected);
    // Expand root and all parent folders along initial path
    return ancestors.slice(0, Math.max(1, ancestors.length - 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tree = useTree<FolderNodeData>({
    rootItemId: '/',
    initialState: {
      expandedItems: initialExpanded,
      selectedItems: [normalizedSelected],
    },
    getItemName: (item) => {
      const data = item.getItemData();
      if (!data) {
        const id = item.getId();
        return id === '/' ? t(locale, 'tree.root') : id.split('/').pop() || id;
      }
      return data.path === '/' ? t(locale, 'tree.root') : data.name;
    },
    isItemFolder: (item) => {
      const data = item.getItemData();
      return data ? data.isDir : true;
    },
    createLoadingItemData: () => ({
      name: '...',
      path: '',
      isDir: true,
    }),
    dataLoader: {
      getItem: async (itemId) => {
        const clean = normalizePath(itemId);
        const cached = nodeCacheRef.current.get(clean);
        if (cached) return cached;
        const name = clean === '/' ? t(locale, 'tree.root') : clean.split('/').pop() || clean;
        const fallback: FolderNodeData = { name, path: clean, isDir: true };
        nodeCacheRef.current.set(clean, fallback);
        return fallback;
      },
      getChildrenWithData: async (itemId) => fetchChildren(itemId),
    },
    features: [asyncDataLoaderFeature, selectionFeature, hotkeysCoreFeature],
    ignoreHotkeysOnInputs: true,
  });

  // Sync external selectedPath into headless-tree selection
  useEffect(() => {
    const currentSel = tree.getState().selectedItems?.[0];
    if (currentSel !== normalizedSelected) {
      tree.setSelectedItems([normalizedSelected]);
    }
  }, [normalizedSelected, tree]);

  useEffect(() => {
    if (creating) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [creating]);

  useEffect(() => {
    if (!refreshFolderSignal) return;
    const target = normalizePath(refreshFolderSignal.path);
    const item = tree.getItemInstance(target);
    item.invalidateChildrenIds();
    if (target !== '/') {
      item.expand();
    }
  }, [refreshFolderSignal, tree]);

  const handleRefresh = async () => {
    setLoadError(null);
    const targetParent =
      nodeCacheRef.current.get(normalizedSelected)?.isDir === false
        ? normalizePath(normalizedSelected.replace(/\/[^/]+$/, '') || '/')
        : normalizedSelected;
    const item = tree.getItemInstance(targetParent);
    await item.invalidateChildrenIds();
    if (targetParent !== '/') {
      item.expand();
    }
  };

  const handleCreateFolderSubmit = async (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (creatingBusy) return;
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setCreateError(t(locale, 'tree.folderNameRequired'));
      return;
    }
    if (/[/\\:*?"<>|]/.test(trimmed) || trimmed === '.' || trimmed === '..') {
      setCreateError(t(locale, 'tree.folderNameInvalid'));
      return;
    }

    const parentDir =
      nodeCacheRef.current.get(normalizedSelected)?.isDir === false
        ? normalizePath(normalizedSelected.replace(/\/[^/]+$/, '') || '/')
        : normalizedSelected;
    const fullPath = parentDir === '/' ? `/${trimmed}` : `${parentDir}/${trimmed}`;

    setCreatingBusy(true);
    setCreateError(null);
    try {
      const src = sourceRef.current;
      const res = await chrome.runtime.sendMessage({
        type: 'SAVU_WEBDAV_MKDIR',
        payload: {
          storageId: src.storageId,
          baseUrl: src.baseUrl,
          username: src.username,
          password: src.password,
          dir: fullPath,
        },
      });
      if (!res?.ok) {
        setCreateError(res?.error || t(locale, 'common.unknownError'));
        return;
      }

      const newNode: FolderNodeData = { name: trimmed, path: fullPath, isDir: true };
      nodeCacheRef.current.set(fullPath, newNode);
      setCreating(false);
      setNewFolderName('');
      if (filterText.trim() && !fullPath.toLowerCase().includes(filterText.trim().toLowerCase())) {
        setFilterText('');
      }
      onNotify?.(t(locale, 'dirPicker.created', { name: trimmed }));

      const parentItem = tree.getItemInstance(parentDir);
      await parentItem.invalidateChildrenIds();
      if (parentDir !== '/') {
        parentItem.expand();
      }
      onSelectPath(fullPath);
      tree.setSelectedItems([fullPath]);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : String(err));
    } finally {
      setCreatingBusy(false);
    }
  };

  const breadcrumbs = useMemo(() => {
    const parts = normalizedSelected === '/' ? [] : normalizedSelected.slice(1).split('/');
    const list: Array<{ label: string; path: string }> = [
      { label: t(locale, 'tree.root'), path: '/' },
    ];
    let acc = '';
    for (const part of parts) {
      acc += `/${part}`;
      list.push({ label: part, path: acc });
    }
    return list;
  }, [normalizedSelected, locale]);

  const query = filterText.trim().toLowerCase();
  const visibleItems = tree.getItems().filter((item) => {
    if (!query) return true;
    const name = item.getItemName().toLowerCase();
    const id = item.getId().toLowerCase();
    return name.includes(query) || id.includes(query);
  });

  const rootLoading = tree.getState().loadingItemChildrens?.includes('/') ?? !rootLoaded;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[#cbd8d0] bg-white">
      {/* Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6eee9] bg-[#f6faf8] px-3 py-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-[11.5px]">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb.path}>
                {idx > 0 && <ChevronRight className="h-3 w-3 flex-none text-[#889c92]" />}
                <button
                  type="button"
                  onClick={() => {
                    onSelectPath(crumb.path);
                    tree.setSelectedItems([crumb.path]);
                    if (crumb.path !== '/') {
                      tree.getItemInstance(crumb.path).expand();
                    }
                  }}
                  className={`max-w-[160px] truncate rounded px-1.5 py-0.5 transition ${
                    isLast
                      ? 'bg-[#e3eee8] font-bold text-[#176249]'
                      : 'font-medium text-[#4d5e56] hover:bg-[#e3eee8]/70 hover:text-[#176249]'
                  }`}
                  title={crumb.path}
                >
                  {crumb.label}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex flex-none items-center gap-1">
          <button
            type="button"
            onClick={handleRefresh}
            title={t(locale, 'common.refresh')}
            className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#cbd8d0] bg-white text-[#4d5e56] hover:border-[#176249] hover:text-[#176249]"
          >
            <RefreshCw className={`h-3 w-3 ${rootLoading ? 'animate-spin' : ''}`} />
          </button>
          {allowCreateFolder && (
            <button
              type="button"
              onClick={() => {
                setCreating((v) => !v);
                setCreateError(null);
              }}
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold transition ${
                creating
                  ? 'border-[#176249] bg-[#176249] text-white'
                  : 'border-[#cbd8d0] bg-white text-[#17251f] hover:border-[#176249] hover:bg-[#e3eee8]'
              }`}
            >
              <FolderPlus className="h-3 w-3" />
              {t(locale, 'dirPicker.newFolder')}
            </button>
          )}
        </div>
      </div>

      {/* Inline Search Filter */}
      <div className="relative border-b border-[#eef3f0] bg-white px-2.5 py-1.5">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-3.5 w-3.5 -translate-y-1/2 text-[#73877d]" />
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
          placeholder={t(locale, 'tree.searchPlaceholder')}
          className="w-full rounded-md border border-[#e0eae4] bg-[#f8faf8] py-1 pr-7 pl-7 text-[11.5px] text-[#17251f] outline-none focus:border-[#176249] focus:bg-white"
        />
        {filterText && (
          <button
            type="button"
            onClick={() => setFilterText('')}
            className="absolute top-1/2 right-4 -translate-y-1/2 text-[#73877d] hover:text-[#17251f]"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Inline New Folder Bar (Zero window.prompt, and <div> instead of <form> so it works inside outer <form> modals!) */}
      {creating && (
        <div className="border-b border-[#b7d6c6] bg-[#f0f8f4] px-3 py-2">
          <div className="mb-1 text-[10.5px] text-[#4d5e56]">
            {t(locale, 'tree.createUnder', { dir: normalizedSelected })}
          </div>
          <div className="flex items-center gap-1.5">
            <Folder className="h-4 w-4 flex-none text-[#176249]" />
            <input
              ref={inputRef}
              type="text"
              value={newFolderName}
              disabled={creatingBusy}
              onChange={(e) => {
                setNewFolderName(e.target.value);
                setCreateError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  void handleCreateFolderSubmit(e);
                } else if (e.key === 'Escape') {
                  e.stopPropagation();
                  setCreating(false);
                  setCreateError(null);
                }
              }}
              placeholder={t(locale, 'tree.newFolderPlaceholder')}
              className="min-w-0 flex-1 rounded-md border border-[#176249] bg-white px-2 py-1 text-xs text-[#17251f] outline-none"
            />
            <button
              type="button"
              disabled={creatingBusy}
              onClick={(e) => void handleCreateFolderSubmit(e)}
              className="inline-flex items-center gap-1 rounded-md bg-[#176249] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#124f3a] disabled:opacity-60"
            >
              {creatingBusy ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Check className="h-3 w-3" />
              )}
              {t(locale, 'tree.createBtn')}
            </button>
            <button
              type="button"
              disabled={creatingBusy}
              onClick={() => {
                setCreating(false);
                setCreateError(null);
              }}
              className="rounded-md border border-[#cbd8d0] bg-white px-2 py-1 text-[11px] text-[#4d5e56] hover:bg-[#f1f5f3]"
            >
              {t(locale, 'common.cancel')}
            </button>
          </div>
          {createError && (
            <div className="mt-1 text-[10.5px] font-medium text-[#b91c1c]">{createError}</div>
          )}
        </div>
      )}

      {/* Root Selectable Row + Async Tree Items */}
      <div
        {...tree.getContainerProps('Remote folder tree')}
        className={`flex-1 overflow-y-auto p-2 text-xs ${maxHeightClass}`}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragOverPath(null);
            if (autoExpandTimerRef.current) {
              window.clearTimeout(autoExpandTimerRef.current);
              autoExpandTimerRef.current = null;
            }
          }
        }}
      >
        {/* Root Folder Entry */}
        <button
          type="button"
          onClick={() => {
            onSelectPath('/');
            tree.setSelectedItems(['/']);
          }}
          onDragOver={(e) => {
            if (!onDropIntoFolder || internalDragActiveRef.current) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            if (dragOverPath !== '/') setDragOverPath('/');
          }}
          onDrop={(e) => {
            if (!onDropIntoFolder || internalDragActiveRef.current) return;
            e.preventDefault();
            e.stopPropagation();
            setDragOverPath(null);
            onDropIntoFolder('/', e.dataTransfer);
          }}
          className={`mb-0.5 flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left transition ${
            dragOverPath === '/'
              ? 'bg-[#d4efe1] font-bold text-[#0f4c38] ring-2 ring-[#176249]'
              : normalizedSelected === '/'
                ? 'bg-[#e3eee8] font-bold text-[#176249] ring-1 ring-[#176249]/35'
                : 'font-semibold text-[#17251f] hover:bg-[#f2f7f4]'
          }`}
        >
          <FolderOpen className="h-4 w-4 flex-none text-[#176249]" />
          <span className="truncate">{t(locale, 'tree.root')}</span>
          {dragOverPath === '/' ? (
            <span className="ml-auto rounded-full bg-[#176249] px-2 py-0.5 text-[10px] font-bold text-white">
              {t(locale, 'filesTab.dropHereBadge')}
            </span>
          ) : (
            <span className="ml-auto font-mono text-[10px] text-[#73877d]">/</span>
          )}
        </button>

        {loadError ? (
          <div className="m-2 rounded-lg border-l-4 border-[#b91c1c] bg-[#fee2e2]/70 p-2.5 text-[11px] text-[#b91c1c]">
            <div>{loadError}</div>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-1.5 rounded bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#b91c1c] shadow-xs hover:bg-[#fef2f2]"
            >
              {t(locale, 'common.retry')}
            </button>
          </div>
        ) : rootLoading && visibleItems.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#4d5e56]">
            <Loader2 className="h-4 w-4 animate-spin text-[#176249]" />
            {t(locale, 'dirPicker.loading')}
          </div>
        ) : rootEmpty && !query ? (
          <div className="py-6 text-center text-[11px] text-[#4d5e56]">
            {mode === 'files' ? t(locale, 'browser.empty') : t(locale, 'dirPicker.empty')}
          </div>
        ) : visibleItems.length === 0 && query ? (
          <div className="py-6 text-center text-[11px] text-[#4d5e56]">
            {t(locale, 'tree.noMatches')}
          </div>
        ) : (
          <div className="space-y-0.5">
            {visibleItems.map((item) => {
              const data = item.getItemData();
              const path = item.getId();
              const isDir = item.isFolder();
              const isExpanded = item.isExpanded();
              const isLoading = item.isLoading();
              const isSelected = normalizedSelected === path;
              const isDragTarget = isDir && dragOverPath === path;
              const level = item.getItemMeta().level;
              const indentPx = 12 + level * 18;
              const fileEntry: WebDavEntry | null = !isDir
                ? {
                    name: data?.name || item.getItemName(),
                    path,
                    isDir: false,
                    size: data?.size,
                    contentType: data?.contentType,
                  }
                : null;

              return (
                <div
                  key={item.getKey()}
                  {...item.getProps()}
                  draggable={!isDir && mode === 'files' && Boolean(onFileDragStart)}
                  style={{ paddingLeft: `${indentPx}px` }}
                  onDragStart={(e) => {
                    if (!fileEntry || !onFileDragStart) return;
                    internalDragActiveRef.current = true;
                    onFileDragStart(fileEntry, e);
                  }}
                  onDragEnd={() => {
                    internalDragActiveRef.current = false;
                    setDragOverPath(null);
                    onFileDragEnd?.();
                  }}
                  onDragOver={(e) => {
                    if (!isDir || !onDropIntoFolder || internalDragActiveRef.current) return;
                    e.preventDefault();
                    e.stopPropagation();
                    e.dataTransfer.dropEffect = 'copy';
                    if (dragOverPath !== path) {
                      setDragOverPath(path);
                      if (autoExpandTimerRef.current) {
                        window.clearTimeout(autoExpandTimerRef.current);
                        autoExpandTimerRef.current = null;
                      }
                      if (!isExpanded) {
                        autoExpandTimerRef.current = window.setTimeout(() => {
                          item.expand();
                        }, 650);
                      }
                    }
                  }}
                  onDrop={(e) => {
                    if (!isDir || !onDropIntoFolder || internalDragActiveRef.current) return;
                    e.preventDefault();
                    e.stopPropagation();
                    if (autoExpandTimerRef.current) {
                      window.clearTimeout(autoExpandTimerRef.current);
                      autoExpandTimerRef.current = null;
                    }
                    setDragOverPath(null);
                    onDropIntoFolder(path, e.dataTransfer);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isDir) {
                      onSelectPath(path);
                      tree.setSelectedItems([path]);
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (isDir) {
                      if (isExpanded) item.collapse();
                      else item.expand();
                    }
                  }}
                  className={`group flex items-center gap-1.5 rounded-lg py-1.5 pr-2 transition select-none ${
                    !isDir && mode === 'files' && onFileDragStart ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                  } ${
                    isDragTarget
                      ? 'bg-[#d4efe1] font-bold text-[#0f4c38] ring-2 ring-[#176249]'
                      : isSelected
                        ? 'bg-[#e3eee8] font-bold text-[#176249] ring-1 ring-[#176249]/35'
                        : 'text-[#17251f] hover:bg-[#f2f7f4]'
                  }`}
                >
                  {isDir ? (
                    <button
                      type="button"
                      aria-label={isExpanded ? 'Collapse' : 'Expand'}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isExpanded) item.collapse();
                        else item.expand();
                      }}
                      className="grid h-5 w-5 flex-none place-items-center rounded text-[#4d5e56] hover:bg-[#d7e7de] hover:text-[#176249]"
                    >
                      {isLoading ? (
                        <Loader2 className="h-3 w-3 animate-spin text-[#176249]" />
                      ) : isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  ) : mode === 'files' && onFileDragStart ? (
                    <span className="grid h-5 w-5 flex-none place-items-center text-[#94a89e] group-hover:text-[#176249]">
                      <GripVertical className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span className="h-5 w-5 flex-none" />
                  )}

                  {isDir ? (
                    isExpanded ? (
                      <FolderOpen className="h-4 w-4 flex-none text-[#176249]" />
                    ) : (
                      <Folder className="h-4 w-4 flex-none text-[#176249]" />
                    )
                  ) : fileEntry &&
                    mode === 'files' &&
                    source.storageId &&
                    isPreviewableImageFile(fileEntry.name, fileEntry.contentType) ? (
                    <RemoteImageThumb
                      storageId={source.storageId}
                      path={fileEntry.path}
                      name={fileEntry.name}
                      size={fileEntry.size}
                    />
                  ) : (
                    <FileIcon className="h-3.5 w-3.5 flex-none text-[#5f746a]" />
                  )}

                  <span className="min-w-0 flex-1 truncate">{item.getItemName()}</span>

                  {isDragTarget && (
                    <span className="flex-none rounded-full bg-[#176249] px-2 py-0.5 text-[10px] font-bold text-white">
                      {t(locale, 'filesTab.dropHereBadge')}
                    </span>
                  )}

                  {!isDir && data?.size !== undefined && (
                    <span className="flex-none text-[10px] text-[#6d8278]">
                      {formatBytes(data.size)}
                    </span>
                  )}

                  {fileEntry && mode === 'files' && onDeliverFile && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeliverFile(fileEntry);
                      }}
                      className="inline-flex flex-none items-center gap-1 rounded bg-[#e3eee8] px-2 py-0.5 text-[10.5px] font-semibold text-[#176249] hover:bg-[#176249] hover:text-white"
                    >
                      <Upload className="h-3 w-3" />
                      {t(locale, 'browser.deliverToPage')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function FolderTree(props: FolderTreeProps) {
  const sourceKey = `${props.source.storageId || ''}|${props.source.baseUrl || ''}|${props.mode || 'folders'}`;
  return <FolderTreeInner key={sourceKey} {...props} />;
}
