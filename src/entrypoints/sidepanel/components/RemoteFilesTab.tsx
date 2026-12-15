import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, ExternalLink, FolderOpen, Plus } from 'lucide-react';
import { BrandLogo } from '../../../components/BrandLogo';
import { FolderTree } from '../../../components/FolderTree';
import { isRemoteStorageProfile } from '../../../lib/cloud/registry';
import { getStorageDisplayName, t } from '../../../lib/i18n';
import { getStorageHomeUrl } from '../../../lib/storage';
import type {
  MediaCandidate,
  ResolvedLocale,
  StorageProfile,
  WebDavEntry,
} from '../../../lib/types';

interface RemoteFilesTabProps {
  locale: ResolvedLocale;
  storages: StorageProfile[];
  onHydrate: () => Promise<void>;
  onOpenDashboard: (section?: 'storage' | 'favorites' | 'preferences' | 'sites') => void;
  onNotify: (msg: string) => void;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function extractImageUrlFromDataTransfer(dt: DataTransfer): string | null {
  const html = dt.getData('text/html');
  if (html) {
    const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (m?.[1] && /^https?:|^data:/i.test(m[1])) {
      return m[1].replace(/&amp;/g, '&');
    }
  }
  const uri = dt.getData('text/uri-list') || dt.getData('text/plain');
  if (uri) {
    const first = uri
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith('#'));
    if (first && /^https?:|^data:/i.test(first)) return first;
  }
  return null;
}

function inferFilenameFromUrl(url: string): { filename: string; format: string } {
  try {
    const u = new URL(url);
    const seg = decodeURIComponent(u.pathname.split('/').pop() || '');
    if (seg && /\.[a-z0-9]{2,5}$/i.test(seg)) {
      const ext = seg.split('.').pop()?.toUpperCase() || 'PNG';
      return { filename: seg, format: ext };
    }
  } catch {
    // ignore
  }
  return { filename: `image_${Date.now()}.png`, format: 'PNG' };
}

export function RemoteFilesTab({
  locale,
  storages,
  onHydrate,
  onOpenDashboard,
  onNotify,
}: RemoteFilesTabProps) {
  const remoteStorages = useMemo(
    () => storages.filter((s) => isRemoteStorageProfile(s)),
    [storages],
  );

  const [activeRemoteId, setActiveRemoteId] = useState<string>('');
  const selectedRemote = useMemo(
    () =>
      remoteStorages.find((s) => s.id === activeRemoteId) ??
      remoteStorages.find((s) => s.isDefault) ??
      remoteStorages[0],
    [remoteStorages, activeRemoteId],
  );
  const [treePath, setTreePath] = useState<string>('/');
  const [refreshSignal, setRefreshSignal] = useState<{ path: string; seq: number } | null>(null);

  const openStorageHome = (st: StorageProfile) => {
    const homeUrl = getStorageHomeUrl(st);
    if (homeUrl) {
      chrome.tabs.create({ url: homeUrl }).catch(() => {});
    }
  };

  const deliverFileToPage = async (storage: StorageProfile, entry: WebDavEntry) => {
    const storageName = getStorageDisplayName(storage, locale);
    onNotify(t(locale, 'browser.readingFile', { storage: storageName, file: entry.name }));
    const readRes = await chrome.runtime.sendMessage({
      type: 'SAVU_WEBDAV_READ_FILE',
      payload: { storageId: storage.id, path: entry.path },
    });
    if (!readRes?.ok) {
      onNotify(
        t(locale, 'browser.readFail', {
          error: readRes?.error || t(locale, 'common.unknownError'),
        }),
      );
      return;
    }
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!activeTab?.id) return;
    const deliverRes = await chrome.tabs
      .sendMessage(activeTab.id, {
        type: 'SAVU_DELIVER_FILES_TO_PAGE',
        payload: {
          files: [{ name: entry.name, mime: readRes.mime, base64: readRes.base64 }],
        },
      })
      .catch(() => null);
    if (deliverRes?.ok) onNotify(t(locale, 'browser.deliverOk', { file: entry.name }));
    else onNotify(deliverRes?.error || t(locale, 'browser.deliverFail'));
  };

  const handleDropIntoFolder = async (folderPath: string, dt: DataTransfer) => {
    if (!selectedRemote) return;
    const storageName = getStorageDisplayName(selectedRemote, locale);

    // 1. Local OS files dropped from Finder / Explorer
    if (dt.files && dt.files.length > 0) {
      const files = Array.from(dt.files);
      for (const file of files) {
        onNotify(
          t(locale, 'filesTab.uploadingDropped', { file: file.name, storage: storageName }),
        );
        try {
          const buf = await file.arrayBuffer();
          const base64 = arrayBufferToBase64(buf);
          const res = await chrome.runtime.sendMessage({
            type: 'SAVU_UPLOAD_DROPPED_FILE',
            payload: {
              storageId: selectedRemote.id,
              dir: folderPath,
              filename: file.name,
              mime: file.type || 'application/octet-stream',
              base64,
            },
          });
          if (res?.ok) {
            onNotify(t(locale, 'filesTab.droppedSaved', { file: file.name, dir: folderPath }));
          } else {
            onNotify(
              t(locale, 'cs.saveFailToast', {
                error: res?.record?.errorMessage || res?.error || t(locale, 'common.unknownError'),
              }),
            );
          }
        } catch (err) {
          onNotify(
            t(locale, 'cs.saveFailToast', {
              error: err instanceof Error ? err.message : String(err),
            }),
          );
        }
      }
      setRefreshSignal((prev) => ({ path: folderPath, seq: (prev?.seq ?? 0) + 1 }));
      await onHydrate();
      return;
    }

    // 2. Webpage image dragged across from active tab
    const dragInfo = await chrome.runtime
      .sendMessage({ type: 'SAVU_GET_DRAG_CANDIDATE' })
      .catch(() => null);
    const droppedUrl = extractImageUrlFromDataTransfer(dt);
    let candidate: MediaCandidate | null = null;
    let pageUrl = '';
    let pageTitle = '';

    if (dragInfo?.ok && dragInfo.item?.candidate) {
      candidate = dragInfo.item.candidate as MediaCandidate;
      pageUrl = dragInfo.item.pageUrl || '';
      pageTitle = dragInfo.item.pageTitle || '';
    } else if (droppedUrl) {
      const { filename, format } = inferFilenameFromUrl(droppedUrl);
      candidate = {
        id: `drop_${Date.now()}`,
        kind: 'image',
        url: droppedUrl,
        filename,
        format,
      };
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      pageUrl = activeTab?.url || '';
      pageTitle = activeTab?.title || '';
    }

    if (!candidate) {
      onNotify(t(locale, 'filesTab.noImageDropped'));
      return;
    }

    onNotify(
      t(locale, 'filesTab.uploadingDropped', { file: candidate.filename, storage: storageName }),
    );
    const res = await chrome.runtime.sendMessage({
      type: 'SAVU_SAVE_MEDIA',
      payload: {
        candidate,
        target: {
          storageId: selectedRemote.id,
          storageName,
          storageKind: selectedRemote.kind,
          storageBrand: selectedRemote.brand,
          dir: folderPath,
          skipAutoSubdir: true,
        },
        pageUrl,
        pageTitle,
        entryPoint: 'drag',
      },
    });
    if (res?.ok) {
      onNotify(
        t(locale, 'filesTab.droppedSaved', {
          file: res.record?.actualFilename || candidate.filename,
          dir: folderPath,
        }),
      );
      setRefreshSignal((prev) => ({ path: folderPath, seq: (prev?.seq ?? 0) + 1 }));
      await onHydrate();
    } else {
      onNotify(
        t(locale, 'cs.saveFailToast', {
          error: res?.record?.errorMessage || res?.error || t(locale, 'common.unknownError'),
        }),
      );
    }
  };

  const handleFileDragStart = (entry: WebDavEntry, e: React.DragEvent) => {
    if (!selectedRemote) return;
    const storageName = getStorageDisplayName(selectedRemote, locale);
    e.dataTransfer.effectAllowed = 'copy';
    try {
      e.dataTransfer.setData(
        'application/x-savu-remote-file',
        JSON.stringify({
          storageId: selectedRemote.id,
          path: entry.path,
          name: entry.name,
          mime: entry.contentType,
        }),
      );
      e.dataTransfer.setData('text/plain', entry.name);
    } catch {
      // ignore restricted dataTransfer writes
    }
    chrome.runtime
      .sendMessage({
        type: 'SAVU_SIDEBAR_DRAG_START',
        payload: {
          storageId: selectedRemote.id,
          storageName,
          path: entry.path,
          name: entry.name,
          mime: entry.contentType,
        },
      })
      .catch(() => {});
  };

  const handleFileDragEnd = () => {
    chrome.runtime.sendMessage({ type: 'SAVU_SIDEBAR_DRAG_END' }).catch(() => {});
  };

  if (remoteStorages.length === 0) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#e6f2ec] text-[#176249]">
          <FolderOpen className="h-6 w-6" />
        </div>
        <div className="text-xs font-bold text-[#17251f]">
          {t(locale, 'filesTab.noRemoteStorages')}
        </div>
        <p className="mt-1 max-w-[240px] text-[11px] leading-relaxed text-[#5e7368]">
          {t(locale, 'filesTab.dragHint')}
        </p>
        <button
          type="button"
          onClick={() => onOpenDashboard('storage')}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#176249] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#124f3a]"
        >
          <Plus className="h-3.5 w-3.5" />
          {t(locale, 'filesTab.connectRemoteBtn')}
        </button>
      </main>
    );
  }

  const homeUrl = selectedRemote ? getStorageHomeUrl(selectedRemote) : null;

  return (
    <main className="flex min-h-0 flex-1 flex-col gap-2 p-3">
      {/* Compact Storage Switcher Bar */}
      <div className="flex flex-none items-center gap-1.5">
        {selectedRemote && <BrandLogo brand={selectedRemote.brand} size="sm" />}
        <select
          value={selectedRemote?.id || ''}
          onChange={(e) => {
            setActiveRemoteId(e.target.value);
            setTreePath('/');
          }}
          className="min-w-0 flex-1 rounded-lg border border-[#cbd8d0] bg-white px-2.5 py-1.5 text-xs font-bold text-[#17251f] focus:border-[#176249] focus:outline-none"
        >
          {remoteStorages.map((st) => (
            <option key={st.id} value={st.id}>
              {getStorageDisplayName(st, locale)}
              {st.isDefault ? ` (${t(locale, 'cs.defaultTag')})` : ''}
            </option>
          ))}
        </select>

        {selectedRemote && homeUrl && (
          <button
            type="button"
            title={t(locale, 'storage.openHome')}
            onClick={() => openStorageHome(selectedRemote)}
            className="grid h-8 w-8 flex-none place-items-center rounded-lg border border-[#cbd8d0] bg-white text-[#4d5e56] hover:border-[#176249] hover:bg-[#e3eee8] hover:text-[#176249]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          title={t(locale, 'filesTab.addOrEdit')}
          onClick={() => onOpenDashboard('storage')}
          className="grid h-8 w-8 flex-none place-items-center rounded-lg border border-[#cbd8d0] bg-white text-[#4d5e56] hover:border-[#176249] hover:bg-[#e3eee8] hover:text-[#176249]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Subtle Bidirectional Drag Hint */}
      <div className="flex flex-none items-center gap-1.5 rounded-lg border border-[#cfe3d8] bg-[#eef7f2] px-2.5 py-1.5 text-[10.5px] font-medium text-[#176249]">
        <ArrowLeftRight className="h-3.5 w-3.5 flex-none" />
        <span className="truncate">{t(locale, 'filesTab.dragHint')}</span>
      </div>

      {/* Full-Height Interactive Bidirectional Folder Tree */}
      {selectedRemote && (
        <div className="flex min-h-0 flex-1 flex-col">
          <FolderTree
            source={{ storageId: selectedRemote.id }}
            selectedPath={treePath}
            onSelectPath={setTreePath}
            locale={locale}
            mode="files"
            allowCreateFolder
            onDeliverFile={(entry) => deliverFileToPage(selectedRemote, entry)}
            onDropIntoFolder={handleDropIntoFolder}
            onFileDragStart={handleFileDragStart}
            onFileDragEnd={handleFileDragEnd}
            refreshFolderSignal={refreshSignal}
            onNotify={onNotify}
            maxHeightClass="max-h-none"
          />
        </div>
      )}
    </main>
  );
}
