import { isRemoteStorageProfile } from '../lib/cloud/registry';
import { formatBytes, isIgnoredRemoteEntry, isPreviewableImageFile } from '../lib/filename';
import { getStorageDisplayName, t } from '../lib/i18n';
import { deliverFilesToInput, type UploadAnchorMatch } from '../lib/media/upload-anchor';
import type { SaveRecord, StorageProfile, WebDavEntry } from '../lib/types';
import type { ContentCtx } from './context';
import {
  createTreeSearchBar,
  renderBrandBadgeHtml,
  SVG_CHEVRON_R,
  SVG_FOLDER,
  SVG_FOLDER_OPEN,
  SVG_REFRESH,
} from './dom-utils';

const PICKER_THUMB_MAX_BYTES = 4 * 1024 * 1024;
const pickerThumbCache = new Map<string, string>();
let activePickerThumbLoads = 0;
const pickerThumbQueue: Array<() => void> = [];

function runPickerThumbTask<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const start = () => {
      activePickerThumbLoads++;
      fn()
        .then(resolve, reject)
        .finally(() => {
          activePickerThumbLoads = Math.max(0, activePickerThumbLoads - 1);
          const next = pickerThumbQueue.shift();
          if (next) next();
        });
    };
    if (activePickerThumbLoads < 3) start();
    else pickerThumbQueue.push(start);
  });
}

const SVG_FILE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#5f746a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
const SVG_IMAGE_PLACEHOLDER = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#176249" stroke-opacity="0.7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`;
const SVG_RECENT_BADGE = `<span style="display:grid;place-items:center;width:24px;height:24px;border-radius:7px;background:#e3eee8;color:#176249;flex:none;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg></span>`;
const SVG_LOCATE = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>`;

type PickerMode = 'recent' | 'local' | 'remote';

// In-page File Picker Modal — supports Recent Saves, Local Computer, and NAS / Cloud drives
export async function openInPageNasPicker(
  ctx: ContentCtx,
  match: UploadAnchorMatch | null,
  opts?: { showLocalFallback?: boolean; interceptToken?: string; fsaReqId?: string },
) {
  await ctx.refreshState();
  const curLoc = ctx.loc();
  const cached = ctx.getCached();
  const allStorages = cached?.storages ?? [];
  const remoteStorages = allStorages.filter((s) => isRemoteStorageProfile(s));
  const localProfile = allStorages.find((s) => s.kind === 'local');
  const storageById = new Map(allStorages.map((s) => [s.id, s]));

  // Completed records eligible for quick re-use (exclude nested ZIP sub-entries)
  const completedRecords = (cached?.records ?? [])
    .filter((r) => r.status === 'completed' && !r.actualFilename.includes('/'))
    .slice(0, 60);
  const localRecords = completedRecords.filter((r) => r.target.storageKind === 'local');

  let settled = false;
  let modalClosed = false;

  // Lock background webpage scroll while modal is open
  const prevHtmlOverflow = document.documentElement.style.overflow;
  const prevBodyOverflow = document.body?.style.overflow ?? '';
  document.documentElement.style.overflow = 'hidden';
  if (document.body) document.body.style.overflow = 'hidden';

  const onModalKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      closeModal(true);
    }
  };

  const closeModal = (cancelFsa = true) => {
    if (modalClosed) return;
    modalClosed = true;
    ctx.modalMaskEl.classList.remove('visible');
    document.documentElement.style.overflow = prevHtmlOverflow;
    if (document.body) document.body.style.overflow = prevBodyOverflow;
    window.removeEventListener('keydown', onModalKey, true);
    if (cancelFsa && opts?.fsaReqId && !settled) {
      settled = true;
      window.dispatchEvent(
        new CustomEvent('savu-fsa-cancel', { detail: { reqId: opts.fsaReqId } }),
      );
    }
  };
  window.addEventListener('keydown', onModalKey, true);

  ctx.modalMaskEl.innerHTML = '';
  const modal = document.createElement('div');
  modal.className = 'savu-modal';
  modal.style.maxWidth = '680px';
  modal.style.borderRadius = '16px';
  modal.onclick = (ev) => ev.stopPropagation();

  const triggerLocalFallback = (ev: MouseEvent) => {
    ev.stopPropagation();
    settled = true;
    closeModal(false);
    if (opts?.fsaReqId) {
      window.dispatchEvent(
        new CustomEvent('savu-fsa-fallback', { detail: { reqId: opts.fsaReqId } }),
      );
      return;
    }
    const target = match?.input ?? null;
    const token = opts?.interceptToken;
    if (target) ctx.setBypassNextInputClick(target);
    if (token) {
      window.dispatchEvent(new CustomEvent('savu-bypass-file-input', { detail: { token } }));
    } else if (target) {
      target.click();
    }
    if (target) {
      window.setTimeout(() => {
        if (ctx.getBypassNextInputClick() === target) ctx.setBypassNextInputClick(null);
      }, 1000);
    }
  };

  const canFallbackLocal =
    opts?.showLocalFallback !== false &&
    Boolean(opts?.showLocalFallback || match?.input || opts?.interceptToken || opts?.fsaReqId);

  const head = document.createElement('div');
  head.className = 'savu-modal-head';
  head.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">${SVG_FOLDER_OPEN}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${t(curLoc, 'cs.pickerTitle')}</span></span>`;

  const headActions = document.createElement('div');
  headActions.style.cssText = 'display:inline-flex;align-items:center;gap:8px;flex:none;';

  if (canFallbackLocal) {
    const localHeaderBtn = document.createElement('button');
    localHeaderBtn.type = 'button';
    localHeaderBtn.textContent = t(curLoc, 'cs.pickerLocalFallback');
    localHeaderBtn.title = t(curLoc, 'cs.pickerLocalFallbackSub');
    localHeaderBtn.style.cssText =
      'display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:8px;border:1px solid #176249;background:#e8f3ed;color:#176249;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background .15s;';
    localHeaderBtn.onmouseenter = () => {
      localHeaderBtn.style.background = '#d8ebe1';
    };
    localHeaderBtn.onmouseleave = () => {
      localHeaderBtn.style.background = '#e8f3ed';
    };
    localHeaderBtn.onclick = triggerLocalFallback;
    headActions.appendChild(localHeaderBtn);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  closeBtn.style.cssText =
    'display:grid;place-items:center;width:26px;height:26px;border-radius:6px;color:#4d5e56;';
  closeBtn.onclick = () => closeModal(true);
  headActions.appendChild(closeBtn);
  head.appendChild(headActions);

  const normalizeDir = (d: string) => {
    const segs = (d || '')
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    return segs.length ? `/${segs.join('/')}` : '/';
  };

  let activeMode: PickerMode =
    completedRecords.length > 0
      ? 'recent'
      : remoteStorages.length > 0
        ? 'remote'
        : 'local';
  let currentStorage: StorageProfile | null =
    remoteStorages.find((s) => s.isDefault) || remoteStorages[0] || null;
  let currentDir = normalizeDir(currentStorage?.defaultDir || '/');
  let filterText = '';
  let loading = false;
  let loadError: string | null = null;
  let delivering = false;
  let selectedEntry: WebDavEntry | null = null;
  let selectedRecord: SaveRecord | null = null;
  const dirCache = new Map<string, Map<string, WebDavEntry[]>>();

  const getCacheFor = (storageId: string) => {
    let m = dirCache.get(storageId);
    if (!m) {
      m = new Map();
      dirCache.set(storageId, m);
    }
    return m;
  };

  const split = document.createElement('div');
  split.className = 'savu-custom-split';

  const sideEl = document.createElement('div');
  sideEl.className = 'savu-custom-side';

  const mainEl = document.createElement('div');
  mainEl.className = 'savu-custom-main';

  split.append(sideEl, mainEl);

  const foot = document.createElement('div');
  foot.className = 'savu-custom-foot';

  const selectedLabel = document.createElement('span');
  selectedLabel.style.cssText =
    'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:#4d5e56;';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'savu-btn';
  cancelBtn.textContent = t(curLoc, 'common.cancel');
  cancelBtn.onclick = () => closeModal(true);

  const confirmBtn = document.createElement('button');
  confirmBtn.type = 'button';
  confirmBtn.className = 'savu-btn primary';
  confirmBtn.textContent = t(curLoc, 'cs.pickerDeliver');
  confirmBtn.disabled = true;

  const hasSelection = () => Boolean(selectedEntry || selectedRecord);

  const deliverFilePayload = (fileName: string, mime: string, base64: string) => {
    const filePayload = [{ name: fileName, mime, base64 }];
    settled = true;
    if (opts?.fsaReqId) {
      window.dispatchEvent(
        new CustomEvent('savu-fsa-resolve', {
          detail: { reqId: opts.fsaReqId, files: filePayload },
        }),
      );
      closeModal(false);
      ctx.showToast(t(curLoc, 'cs.pickerDeliverOk', { file: fileName }));
      return;
    }
    if (match?.input && document.contains(match.input)) {
      const delivered = deliverFilesToInput(match.input, filePayload, match.anchor);
      closeModal(false);
      ctx.showToast(
        delivered.ok
          ? t(curLoc, 'cs.pickerDeliverOk', { file: fileName })
          : delivered.error || t(curLoc, 'cs.pickerDeliverFail'),
      );
      return;
    }
    if (opts?.interceptToken) {
      window.dispatchEvent(
        new CustomEvent('savu-deliver-intercepted-input', {
          detail: { token: opts.interceptToken, files: filePayload },
        }),
      );
      closeModal(false);
      ctx.showToast(t(curLoc, 'cs.pickerDeliverOk', { file: fileName }));
      return;
    }
    closeModal(false);
    ctx.showToast(t(curLoc, 'cs.pickerDeliverFail'));
  };

  const deliverSelectedEntry = async (entry: WebDavEntry) => {
    if (delivering || entry.isDir || !currentStorage) return;
    delivering = true;
    confirmBtn.disabled = true;
    confirmBtn.textContent = t(curLoc, 'cs.pickerReading');
    try {
      const readRes = await chrome.runtime.sendMessage({
        type: 'SAVU_WEBDAV_READ_FILE',
        payload: { storageId: currentStorage.id, path: entry.path },
      });
      if (modalClosed) return;
      if (!readRes?.ok) {
        ctx.showToast(
          t(curLoc, 'cs.pickerReadFail', {
            error: readRes?.error || t(curLoc, 'common.unknownError'),
          }),
        );
        delivering = false;
        confirmBtn.disabled = !hasSelection();
        confirmBtn.textContent = t(curLoc, 'cs.pickerDeliver');
        return;
      }
      deliverFilePayload(entry.name, readRes.mime, readRes.base64);
    } catch (err) {
      ctx.showToast(
        t(curLoc, 'cs.pickerReadFail', {
          error: err instanceof Error ? err.message : t(curLoc, 'common.unknownError'),
        }),
      );
      delivering = false;
      confirmBtn.disabled = !hasSelection();
      confirmBtn.textContent = t(curLoc, 'cs.pickerDeliver');
    }
  };

  const deliverSelectedRecord = async (rec: SaveRecord) => {
    if (delivering) return;
    delivering = true;
    confirmBtn.disabled = true;
    confirmBtn.textContent = t(curLoc, 'cs.pickerReading');
    try {
      const readRes = await chrome.runtime.sendMessage({
        type: 'SAVU_READ_RECORD_FILE',
        payload: { recordId: rec.id },
      });
      if (modalClosed) return;
      if (!readRes?.ok) {
        if (readRes?.needsLocalPicker && rec.downloadId !== undefined) {
          chrome.runtime
            .sendMessage({ type: 'SAVU_OPEN_RECORD_LOCATION', payload: { recordId: rec.id } })
            .catch(() => {});
        }
        ctx.showToast(
          readRes?.error ||
            t(curLoc, 'cs.pickerReadFail', { error: t(curLoc, 'common.unknownError') }),
        );
        delivering = false;
        confirmBtn.disabled = !hasSelection();
        confirmBtn.textContent = t(curLoc, 'cs.pickerDeliver');
        return;
      }
      deliverFilePayload(readRes.filename || rec.actualFilename, readRes.mime, readRes.base64);
    } catch (err) {
      ctx.showToast(
        t(curLoc, 'cs.pickerReadFail', {
          error: err instanceof Error ? err.message : t(curLoc, 'common.unknownError'),
        }),
      );
      delivering = false;
      confirmBtn.disabled = !hasSelection();
      confirmBtn.textContent = t(curLoc, 'cs.pickerDeliver');
    }
  };

  confirmBtn.onclick = () => {
    if (selectedEntry) deliverSelectedEntry(selectedEntry);
    else if (selectedRecord) deliverSelectedRecord(selectedRecord);
  };

  foot.append(selectedLabel, cancelBtn, confirmBtn);
  modal.append(head, split, foot);
  ctx.modalMaskEl.appendChild(modal);
  ctx.modalMaskEl.onclick = (ev) => {
    if (ev.target === ctx.modalMaskEl) closeModal(true);
  };
  ctx.modalMaskEl.classList.add('visible');

  const getRecordStorageLabel = (rec: SaveRecord) => {
    const profile = storageById.get(rec.target.storageId);
    if (profile) return getStorageDisplayName(profile, curLoc);
    if (rec.target.storageKind === 'local') return t(curLoc, 'common.localComputer');
    return rec.target.storageName;
  };

  const updateFooter = () => {
    if (selectedEntry) {
      selectedLabel.textContent = `${selectedEntry.name}${selectedEntry.size ? ` · ${formatBytes(selectedEntry.size)}` : ''}`;
      selectedLabel.style.color = '#176249';
      selectedLabel.style.fontWeight = '600';
      confirmBtn.disabled = delivering;
    } else if (selectedRecord) {
      const sizeStr = selectedRecord.sizeBytes ? ` · ${formatBytes(selectedRecord.sizeBytes)}` : '';
      selectedLabel.textContent = `${selectedRecord.actualFilename}${sizeStr}`;
      selectedLabel.style.color = '#176249';
      selectedLabel.style.fontWeight = '600';
      confirmBtn.disabled = delivering;
    } else if (activeMode === 'recent') {
      selectedLabel.textContent = `${t(curLoc, 'cs.pickerRecentTitle')} · ${t(curLoc, 'cs.pickerRecentSub', { count: completedRecords.length })}`;
      selectedLabel.style.color = '#4d5e56';
      selectedLabel.style.fontWeight = '400';
      confirmBtn.disabled = true;
    } else if (activeMode === 'local') {
      selectedLabel.textContent = `${t(curLoc, 'common.localComputer')} · ${localProfile?.defaultDir || 'Savu'}`;
      selectedLabel.style.color = '#4d5e56';
      selectedLabel.style.fontWeight = '400';
      confirmBtn.disabled = true;
    } else if (currentStorage) {
      selectedLabel.textContent = `${getStorageDisplayName(currentStorage, curLoc)} · ${currentDir}`;
      selectedLabel.style.color = '#4d5e56';
      selectedLabel.style.fontWeight = '400';
      confirmBtn.disabled = true;
    } else {
      selectedLabel.textContent = '';
      confirmBtn.disabled = true;
    }
  };

  const loadDir = async (dir: string, force = false) => {
    if (!currentStorage) return;
    const clean = normalizeDir(dir);
    currentDir = clean;
    selectedEntry = null;
    selectedRecord = null;
    loadError = null;
    updateFooter();

    const cache = getCacheFor(currentStorage.id);
    if (!force && cache.has(clean)) {
      loading = false;
      renderMain();
      return;
    }

    loading = true;
    renderMain();
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'SAVU_WEBDAV_LIST',
        payload: { storageId: currentStorage.id, dir: clean },
      });
      if (modalClosed) return;
      if (!res?.ok) {
        loadError = res?.error || t(curLoc, 'common.unknownError');
        return;
      }
      const entries = ((res.entries || []) as WebDavEntry[]).filter(
        (e) => !isIgnoredRemoteEntry(e.name),
      );
      cache.set(clean, entries);
    } catch (err) {
      if (!modalClosed) {
        loadError = err instanceof Error ? err.message : t(curLoc, 'common.unknownError');
      }
    } finally {
      if (!modalClosed) {
        loading = false;
        renderMain();
      }
    }
  };

  const renderSidebar = () => {
    sideEl.innerHTML = '';

    // 1. Recent Saves
    const recentBtn = document.createElement('button');
    recentBtn.type = 'button';
    recentBtn.className = `savu-custom-st-btn${activeMode === 'recent' ? ' active' : ''}`;
    recentBtn.innerHTML = `${SVG_RECENT_BADGE}<span class="savu-st-meta"><strong></strong><small></small></span>`;
    const rStrong = recentBtn.querySelector('strong');
    const rSmall = recentBtn.querySelector('small');
    if (rStrong) rStrong.textContent = t(curLoc, 'cs.pickerRecentTitle');
    if (rSmall) rSmall.textContent = t(curLoc, 'cs.pickerRecentSub', { count: completedRecords.length });
    recentBtn.onclick = () => {
      if (activeMode === 'recent') return;
      activeMode = 'recent';
      selectedEntry = null;
      selectedRecord = null;
      filterText = '';
      renderSidebar();
      updateFooter();
      renderMain();
    };
    sideEl.appendChild(recentBtn);

    // 2. Local Computer category
    const localBtn = document.createElement('button');
    localBtn.type = 'button';
    localBtn.className = `savu-custom-st-btn${activeMode === 'local' ? ' active' : ''}`;
    localBtn.innerHTML = `${renderBrandBadgeHtml('local')}<span class="savu-st-meta"><strong></strong><small></small></span>`;
    const lStrong = localBtn.querySelector('strong');
    const lSmall = localBtn.querySelector('small');
    if (lStrong) lStrong.textContent = t(curLoc, 'common.localComputer');
    if (lSmall) lSmall.textContent = localProfile?.defaultDir || t(curLoc, 'cs.pickerLocalSub');
    localBtn.onclick = () => {
      if (activeMode === 'local') return;
      activeMode = 'local';
      selectedEntry = null;
      selectedRecord = null;
      filterText = '';
      renderSidebar();
      updateFooter();
      renderMain();
    };
    sideEl.appendChild(localBtn);

    if (remoteStorages.length > 0) {
      const divider = document.createElement('div');
      divider.style.cssText = 'height:1px;background:#e3ece7;margin:4px 6px;';
      sideEl.appendChild(divider);
    }

    // 3. Remote NAS / Cloud storages
    for (const st of remoteStorages) {
      const isSelected = activeMode === 'remote' && currentStorage?.id === st.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `savu-custom-st-btn${isSelected ? ' active' : ''}`;
      btn.innerHTML = `${renderBrandBadgeHtml(st.brand)}<span class="savu-st-meta"><strong></strong><small></small></span>`;
      const strong = btn.querySelector('strong');
      const small = btn.querySelector('small');
      if (strong) strong.textContent = getStorageDisplayName(st, curLoc);
      if (small) small.textContent = st.defaultDir || '/';
      btn.onclick = () => {
        if (activeMode === 'remote' && currentStorage?.id === st.id) return;
        activeMode = 'remote';
        currentStorage = st;
        selectedEntry = null;
        selectedRecord = null;
        filterText = '';
        renderSidebar();
        loadDir(st.defaultDir || '/');
      };
      sideEl.appendChild(btn);
    }
  };

  const attachLazyThumb = (
    thumbBox: HTMLElement,
    storageId: string,
    entry: { path: string; name: string; size?: number; contentType?: string },
  ) => {
    const cacheKey = `${storageId}::${entry.path}`;
    const cachedSrc = pickerThumbCache.get(cacheKey);
    const applyImg = (dataUrl: string) => {
      thumbBox.innerHTML = '';
      const img = document.createElement('img');
      img.src = dataUrl;
      img.alt = entry.name;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
      thumbBox.appendChild(img);
    };
    if (cachedSrc) {
      applyImg(cachedSrc);
      return;
    }
    if (entry.size && entry.size > PICKER_THUMB_MAX_BYTES) return;
    void runPickerThumbTask(async () => {
      if (modalClosed || !thumbBox.isConnected) return;
      try {
        const res = await chrome.runtime.sendMessage({
          type: 'SAVU_WEBDAV_READ_FILE',
          payload: { storageId, path: entry.path },
        });
        if (!res?.ok || !res.base64) return;
        const mime = res.mime && res.mime !== 'application/octet-stream' ? res.mime : 'image/png';
        const dataUrl = `data:${mime};base64,${res.base64}`;
        pickerThumbCache.set(cacheKey, dataUrl);
        if (pickerThumbCache.size > 100) {
          const firstKey = pickerThumbCache.keys().next().value;
          if (firstKey) pickerThumbCache.delete(firstKey);
        }
        if (!modalClosed && thumbBox.isConnected) applyImg(dataUrl);
      } catch {
        // keep placeholder icon
      }
    });
  };

  const renderRecordsView = (recordsList: SaveRecord[], isLocalCategory: boolean) => {
    mainEl.innerHTML = '';

    if (isLocalCategory && canFallbackLocal) {
      const localCardWrap = document.createElement('div');
      localCardWrap.style.cssText = 'padding:10px 10px 2px;';
      const localCardBtn = document.createElement('button');
      localCardBtn.type = 'button';
      localCardBtn.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;width:100%;padding:10px 12px;border:1px solid #176249;background:#e8f3ed;color:#17251f;border-radius:10px;cursor:pointer;text-align:left;transition:background .15s;';
      localCardBtn.onmouseenter = () => {
        localCardBtn.style.background = '#d8ebe1';
      };
      localCardBtn.onmouseleave = () => {
        localCardBtn.style.background = '#e8f3ed';
      };
      localCardBtn.innerHTML = `<span style="display:flex;flex-direction:column;gap:2px;"><strong style="font-size:12.5px;color:#176249;">${t(curLoc, 'cs.pickerLocalFallback')}</strong><small style="font-size:11px;color:#4d5e56;">${t(curLoc, 'cs.pickerLocalFallbackSub')}</small></span><span style="font-size:14px;color:#176249;font-weight:700;">→</span>`;
      localCardBtn.onclick = triggerLocalFallback;
      localCardWrap.appendChild(localCardBtn);
      mainEl.appendChild(localCardWrap);
    }

    const { wrap: searchWrap } = createTreeSearchBar({
      value: filterText,
      placeholder: t(curLoc, 'cs.pickerSearchRecent'),
      onInput: (val) => {
        filterText = val;
        renderRecordRows();
      },
    });

    const listScroll = document.createElement('div');
    listScroll.className = 'savu-tree-scroll';

    const renderRecordRows = () => {
      listScroll.innerHTML = '';
      const q = filterText.trim().toLowerCase();
      const filtered = q
        ? recordsList.filter((r) =>
            `${r.actualFilename} ${getRecordStorageLabel(r)} ${r.target.dir} ${r.sourceHost}`
              .toLowerCase()
              .includes(q),
          )
        : recordsList;

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.style.cssText = 'padding:28px 14px;text-align:center;color:#5e7368;font-size:12px;';
        empty.textContent = q
          ? t(curLoc, 'tree.noMatches')
          : isLocalCategory
            ? t(curLoc, 'cs.pickerLocalEmpty')
            : t(curLoc, 'cs.pickerRecentEmpty');
        listScroll.appendChild(empty);
        return;
      }

      for (const rec of filtered) {
        const isSel = selectedRecord?.id === rec.id;
        const row = document.createElement('div');
        row.className = `savu-tree-row${isSel ? ' selected' : ''}`;
        row.style.cssText = 'padding:6px 10px;gap:9px;min-height:42px;align-items:center;';

        const isImg = rec.kind === 'image' || isPreviewableImageFile(rec.actualFilename);
        const thumbBox = document.createElement('span');
        thumbBox.style.cssText = isImg
          ? 'display:grid;place-items:center;width:30px;height:30px;flex:none;border-radius:6px;overflow:hidden;border:1px solid #d5e2db;background:#eef5f1;'
          : 'display:grid;place-items:center;width:30px;height:30px;flex:none;border-radius:6px;background:#f2f6f4;';
        thumbBox.innerHTML = isImg ? SVG_IMAGE_PLACEHOLDER : SVG_FILE;

        if (rec.thumbnailDataUrl) {
          thumbBox.innerHTML = '';
          const img = document.createElement('img');
          img.src = rec.thumbnailDataUrl;
          img.alt = rec.actualFilename;
          img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
          thumbBox.appendChild(img);
        } else if (isImg && rec.target.storageKind !== 'local') {
          const dir = (rec.target.dir || '/').replace(/\/+$/, '');
          const fallbackPath = `${dir.startsWith('/') ? dir : `/${dir}`}/${rec.actualFilename}`.replace(
            /\/{2,}/g,
            '/',
          );
          attachLazyThumb(thumbBox, rec.target.storageId, {
            path: rec.actualPath || fallbackPath,
            name: rec.actualFilename,
            size: rec.sizeBytes,
          });
        } else if (isImg && /^https?:\/\//i.test(rec.sourceUrl || '')) {
          thumbBox.innerHTML = '';
          const img = document.createElement('img');
          img.src = rec.sourceUrl;
          img.alt = rec.actualFilename;
          img.loading = 'lazy';
          img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
          img.onerror = () => {
            thumbBox.innerHTML = SVG_IMAGE_PLACEHOLDER;
          };
          thumbBox.appendChild(img);
        }

        const metaCol = document.createElement('div');
        metaCol.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'savu-tree-label';
        nameSpan.style.fontWeight = '600';
        nameSpan.textContent = rec.actualFilename;
        nameSpan.title = rec.actualFilename;

        const subSpan = document.createElement('span');
        subSpan.style.cssText =
          'font-size:10.5px;color:#6d8278;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
        const subParts = [getRecordStorageLabel(rec)];
        if (rec.target.dir) subParts.push(rec.target.dir);
        if (rec.sizeBytes) subParts.push(formatBytes(rec.sizeBytes));
        subSpan.textContent = subParts.join(' · ');

        metaCol.append(nameSpan, subSpan);
        row.append(thumbBox, metaCol);

        if (rec.target.storageKind === 'local' && rec.downloadId !== undefined) {
          const locateBtn = document.createElement('button');
          locateBtn.type = 'button';
          locateBtn.title = t(curLoc, 'cs.pickerLocateFolder');
          locateBtn.innerHTML = SVG_LOCATE;
          locateBtn.style.cssText =
            'display:grid;place-items:center;width:26px;height:26px;flex:none;border-radius:6px;border:1px solid #d5e2db;background:#fff;color:#4d5e56;cursor:pointer;';
          locateBtn.onclick = (ev) => {
            ev.stopPropagation();
            chrome.runtime
              .sendMessage({ type: 'SAVU_OPEN_RECORD_LOCATION', payload: { recordId: rec.id } })
              .catch(() => {});
          };
          row.appendChild(locateBtn);
        }

        row.onclick = () => {
          selectedEntry = null;
          selectedRecord = rec;
          updateFooter();
          listScroll.querySelectorAll('.savu-tree-row.selected').forEach((el) => {
            el.classList.remove('selected');
          });
          row.classList.add('selected');
        };
        row.ondblclick = () => {
          selectedEntry = null;
          selectedRecord = rec;
          updateFooter();
          deliverSelectedRecord(rec);
        };

        listScroll.appendChild(row);
      }
    };

    mainEl.append(searchWrap, listScroll);
    renderRecordRows();
  };

  const renderMain = () => {
    if (activeMode === 'recent') {
      renderRecordsView(completedRecords, false);
      return;
    }
    if (activeMode === 'local') {
      renderRecordsView(localRecords, true);
      return;
    }
    if (!currentStorage) {
      mainEl.innerHTML = '';
      const emptyBox = document.createElement('div');
      emptyBox.style.cssText = 'padding:28px 16px;text-align:center;color:#4d5e56;font-size:12px;';
      emptyBox.textContent = t(curLoc, 'cs.pickerEmpty');
      mainEl.appendChild(emptyBox);
      return;
    }

    mainEl.innerHTML = '';

    // 1. Breadcrumb bar + refresh button
    const crumbBar = document.createElement('div');
    crumbBar.style.cssText =
      'display:flex;align-items:center;gap:4px;padding:8px 10px;border-bottom:1px solid #edf3ef;background:#fbfdfb;flex-wrap:wrap;';

    const crumbScroll = document.createElement('div');
    crumbScroll.style.cssText =
      'display:flex;align-items:center;gap:2px;flex:1;min-width:0;overflow-x:auto;font-size:11.5px;';

    const makeCrumb = (label: string, targetDir: string, isLast: boolean) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = isLast
        ? 'padding:2px 7px;border-radius:6px;background:#e3eee8;color:#176249;font-weight:700;white-space:nowrap;'
        : 'padding:2px 6px;border-radius:6px;color:#4d5e56;font-weight:500;white-space:nowrap;';
      if (!isLast) {
        b.onclick = () => loadDir(targetDir);
      }
      return b;
    };

    const segs = currentDir === '/' ? [] : currentDir.split('/').filter(Boolean);
    crumbScroll.appendChild(makeCrumb(t(curLoc, 'tree.root'), '/', segs.length === 0));
    segs.forEach((seg, idx) => {
      const sep = document.createElement('span');
      sep.textContent = '/';
      sep.style.cssText = 'color:#9cb0a5;padding:0 1px;font-size:11px;';
      crumbScroll.appendChild(sep);
      const path = `/${segs.slice(0, idx + 1).join('/')}`;
      crumbScroll.appendChild(makeCrumb(seg, path, idx === segs.length - 1));
    });

    const refreshBtn = document.createElement('button');
    refreshBtn.type = 'button';
    refreshBtn.title = t(curLoc, 'common.refresh');
    refreshBtn.innerHTML = SVG_REFRESH;
    refreshBtn.style.cssText =
      'display:grid;place-items:center;width:26px;height:26px;border-radius:6px;border:1px solid #d5e2db;background:#fff;color:#4d5e56;flex:none;';
    refreshBtn.onclick = () => loadDir(currentDir, true);

    crumbBar.append(crumbScroll, refreshBtn);

    // 2. Search input
    const { wrap: searchWrap } = createTreeSearchBar({
      value: filterText,
      placeholder: t(curLoc, 'tree.searchPlaceholder'),
      onInput: (val) => {
        filterText = val;
        renderList();
      },
    });

    // 3. Scrollable file & folder list
    const listScroll = document.createElement('div');
    listScroll.className = 'savu-tree-scroll';

    const renderList = () => {
      listScroll.innerHTML = '';
      if (!currentStorage) return;

      if (loading) {
        const msg = document.createElement('div');
        msg.style.cssText = 'padding:28px 12px;text-align:center;color:#5e7368;font-size:12px;';
        msg.textContent = t(curLoc, 'browser.loading');
        listScroll.appendChild(msg);
        return;
      }

      if (loadError) {
        const errBox = document.createElement('div');
        errBox.style.cssText = 'padding:24px 14px;text-align:center;color:#b42318;font-size:12px;';
        errBox.textContent = loadError;
        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'savu-btn';
        retryBtn.style.marginTop = '10px';
        retryBtn.textContent = t(curLoc, 'common.refresh');
        retryBtn.onclick = () => loadDir(currentDir, true);
        const wrap = document.createElement('div');
        wrap.append(errBox, retryBtn);
        wrap.style.textAlign = 'center';
        listScroll.appendChild(wrap);
        return;
      }

      const rawEntries = getCacheFor(currentStorage.id).get(currentDir) ?? [];
      const q = filterText.trim().toLowerCase();
      const filtered = q
        ? rawEntries.filter((e) => e.name.toLowerCase().includes(q))
        : rawEntries;

      if (currentDir !== '/' && !q) {
        const upRow = document.createElement('div');
        upRow.className = 'savu-tree-row';
        upRow.style.paddingLeft = '10px';
        upRow.innerHTML = `<span class="savu-tree-label" style="color:#4d5e56;font-weight:600;">${t(curLoc, 'browser.goUp')}</span>`;
        upRow.onclick = () => loadDir(currentDir.replace(/\/[^/]+\/?$/, '') || '/');
        listScroll.appendChild(upRow);
      }

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.style.cssText = 'padding:28px 12px;text-align:center;color:#5e7368;font-size:12px;';
        empty.textContent = q ? t(curLoc, 'tree.noMatches') : t(curLoc, 'browser.empty');
        listScroll.appendChild(empty);
        return;
      }

      for (const entry of filtered) {
        const isSel = selectedEntry?.path === entry.path;
        const row = document.createElement('div');
        row.className = `savu-tree-row${isSel ? ' selected' : ''}`;
        row.style.cssText =
          'padding:6px 10px;gap:9px;min-height:36px;align-items:center;';

        if (entry.isDir) {
          const iconWrap = document.createElement('span');
          iconWrap.style.cssText = 'display:grid;place-items:center;width:26px;height:26px;flex:none;';
          iconWrap.innerHTML = SVG_FOLDER;

          const label = document.createElement('span');
          label.className = 'savu-tree-label';
          label.style.fontWeight = '600';
          label.textContent = entry.name;

          const chev = document.createElement('span');
          chev.style.cssText = 'display:grid;place-items:center;color:#73877d;flex:none;';
          chev.innerHTML = SVG_CHEVRON_R;

          row.append(iconWrap, label, chev);
          row.onclick = () => loadDir(entry.path);
        } else {
          const isImg = isPreviewableImageFile(entry.name, entry.contentType);
          const thumbBox = document.createElement('span');
          thumbBox.style.cssText = isImg
            ? 'display:grid;place-items:center;width:28px;height:28px;flex:none;border-radius:6px;overflow:hidden;border:1px solid #d5e2db;background:#eef5f1;'
            : 'display:grid;place-items:center;width:28px;height:28px;flex:none;border-radius:6px;background:#f2f6f4;';
          thumbBox.innerHTML = isImg ? SVG_IMAGE_PLACEHOLDER : SVG_FILE;
          if (isImg) {
            attachLazyThumb(thumbBox, currentStorage.id, entry);
          }

          const label = document.createElement('span');
          label.className = 'savu-tree-label';
          label.textContent = entry.name;
          label.title = entry.name;

          const sizeSpan = document.createElement('span');
          sizeSpan.style.cssText = 'flex:none;font-size:10.5px;color:#6d8278;';
          sizeSpan.textContent = entry.size ? formatBytes(entry.size) : '';

          row.append(thumbBox, label, sizeSpan);
          row.onclick = () => {
            selectedRecord = null;
            selectedEntry = entry;
            updateFooter();
            listScroll.querySelectorAll('.savu-tree-row.selected').forEach((el) => {
              el.classList.remove('selected');
            });
            row.classList.add('selected');
          };
          row.ondblclick = () => {
            selectedRecord = null;
            selectedEntry = entry;
            updateFooter();
            deliverSelectedEntry(entry);
          };
        }

        listScroll.appendChild(row);
      }
    };

    mainEl.append(crumbBar, searchWrap, listScroll);
    renderList();
  };

  renderSidebar();
  updateFooter();
  if (activeMode === 'remote' && currentStorage) {
    loadDir(currentDir);
  } else {
    renderMain();
  }
}
