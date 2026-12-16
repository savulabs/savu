import { isRemoteStorageProfile } from '../lib/cloud/registry';
import { formatBytes, isIgnoredRemoteEntry, isPreviewableImageFile } from '../lib/filename';
import { getStorageDisplayName, t } from '../lib/i18n';
import { deliverFilesToInput, type UploadAnchorMatch } from '../lib/media/upload-anchor';
import type { StorageProfile, WebDavEntry } from '../lib/types';
import type { ContentCtx } from './context';
import {
  renderBrandBadgeHtml,
  SVG_CHEVRON_R,
  SVG_FOLDER,
  SVG_FOLDER_OPEN,
  SVG_REFRESH,
  SVG_SEARCH,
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

// In-page NAS / Cloud File Picker Modal — unified 2-column UI matching folder-save-modal.ts
export async function openInPageNasPicker(
  ctx: ContentCtx,
  match: UploadAnchorMatch | null,
  opts?: { showLocalFallback?: boolean; interceptToken?: string; fsaReqId?: string },
) {
  await ctx.refreshState();
  const curLoc = ctx.loc();
  const cached = ctx.getCached();
  const remoteStorages = (cached?.storages ?? []).filter((s) => isRemoteStorageProfile(s));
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

  const head = document.createElement('div');
  head.className = 'savu-modal-head';
  head.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px;">${SVG_FOLDER_OPEN}<span>${t(curLoc, 'cs.pickerTitle')}</span></span>`;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  closeBtn.style.cssText =
    'display:grid;place-items:center;width:26px;height:26px;border-radius:6px;color:#4d5e56;';
  closeBtn.onclick = () => closeModal(true);
  head.appendChild(closeBtn);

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
    const token = opts?.interceptToken || target?.getAttribute('data-savu-upload-token');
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

  if (remoteStorages.length === 0) {
    const body = document.createElement('div');
    body.className = 'savu-modal-body';
    if (opts?.showLocalFallback) {
      const localBtn = document.createElement('button');
      localBtn.type = 'button';
      localBtn.className = 'savu-btn-secondary';
      localBtn.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;width:100%;padding:10px 12px;border:1px solid #176249;background:#e3eee8;color:#17251f;border-radius:9px;cursor:pointer;text-align:left;';
      localBtn.innerHTML = `<span style="display:flex;flex-direction:column;gap:2px;"><strong style="font-size:12.5px;color:#176249;">${t(curLoc, 'cs.pickerLocalFallback')}</strong><small style="font-size:11px;color:#4d5e56;">${t(curLoc, 'cs.pickerLocalFallbackSub')}</small></span><span style="font-size:13px;color:#176249;font-weight:700;">→</span>`;
      localBtn.onclick = triggerLocalFallback;
      body.appendChild(localBtn);
    }
    const emptyBox = document.createElement('div');
    emptyBox.style.cssText = 'padding:24px 16px;text-align:center;color:#4d5e56;font-size:12px;';
    emptyBox.textContent = t(curLoc, 'cs.pickerEmpty');
    body.appendChild(emptyBox);
    modal.append(head, body);
    ctx.modalMaskEl.appendChild(modal);
    ctx.modalMaskEl.onclick = (ev) => {
      if (ev.target === ctx.modalMaskEl) closeModal(true);
    };
    ctx.modalMaskEl.classList.add('visible');
    return;
  }

  const normalizeDir = (d: string) => {
    const segs = (d || '')
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    return segs.length ? `/${segs.join('/')}` : '/';
  };

  let currentStorage: StorageProfile =
    remoteStorages.find((s) => s.isDefault) || remoteStorages[0];
  let currentDir = normalizeDir(currentStorage.defaultDir || '/');
  let filterText = '';
  let loading = false;
  let loadError: string | null = null;
  let delivering = false;
  let selectedEntry: WebDavEntry | null = null;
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

  const deliverSelectedEntry = async (entry: WebDavEntry) => {
    if (delivering || entry.isDir) return;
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
        confirmBtn.disabled = !selectedEntry;
        confirmBtn.textContent = t(curLoc, 'cs.pickerDeliver');
        return;
      }
      const filePayload = [{ name: entry.name, mime: readRes.mime, base64: readRes.base64 }];
      settled = true;
      if (opts?.fsaReqId) {
        window.dispatchEvent(
          new CustomEvent('savu-fsa-resolve', {
            detail: { reqId: opts.fsaReqId, files: filePayload },
          }),
        );
        closeModal(false);
        ctx.showToast(t(curLoc, 'cs.pickerDeliverOk', { file: entry.name }));
        return;
      }
      if (match?.input && document.contains(match.input)) {
        const delivered = deliverFilesToInput(match.input, filePayload, match.anchor);
        closeModal(false);
        ctx.showToast(
          delivered.ok
            ? t(curLoc, 'cs.pickerDeliverOk', { file: entry.name })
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
        ctx.showToast(t(curLoc, 'cs.pickerDeliverOk', { file: entry.name }));
        return;
      }
      closeModal(false);
      ctx.showToast(t(curLoc, 'cs.pickerDeliverFail'));
    } catch (err) {
      ctx.showToast(
        t(curLoc, 'cs.pickerReadFail', {
          error: err instanceof Error ? err.message : t(curLoc, 'common.unknownError'),
        }),
      );
      delivering = false;
      confirmBtn.disabled = !selectedEntry;
      confirmBtn.textContent = t(curLoc, 'cs.pickerDeliver');
    }
  };

  confirmBtn.onclick = () => {
    if (selectedEntry) deliverSelectedEntry(selectedEntry);
  };

  foot.append(selectedLabel, cancelBtn, confirmBtn);
  modal.append(head, split, foot);
  ctx.modalMaskEl.appendChild(modal);
  ctx.modalMaskEl.onclick = (ev) => {
    if (ev.target === ctx.modalMaskEl) closeModal(true);
  };
  ctx.modalMaskEl.classList.add('visible');

  const updateFooter = () => {
    if (selectedEntry) {
      selectedLabel.textContent = `${selectedEntry.name}${selectedEntry.size ? ` · ${formatBytes(selectedEntry.size)}` : ''}`;
      selectedLabel.style.color = '#176249';
      selectedLabel.style.fontWeight = '600';
      confirmBtn.disabled = delivering;
    } else {
      selectedLabel.textContent = `${getStorageDisplayName(currentStorage, curLoc)} · ${currentDir}`;
      selectedLabel.style.color = '#4d5e56';
      selectedLabel.style.fontWeight = '400';
      confirmBtn.disabled = true;
    }
  };

  const loadDir = async (dir: string, force = false) => {
    const clean = normalizeDir(dir);
    currentDir = clean;
    selectedEntry = null;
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
    if (opts?.showLocalFallback) {
      const localBtn = document.createElement('button');
      localBtn.type = 'button';
      localBtn.className = 'savu-custom-st-btn';
      localBtn.style.cssText =
        'border:1px solid #176249;background:#e3eee8;margin-bottom:4px;';
      localBtn.innerHTML = `${renderBrandBadgeHtml('local')}<span class="savu-st-meta"><strong style="color:#176249;"></strong><small></small></span>`;
      const strong = localBtn.querySelector('strong');
      const small = localBtn.querySelector('small');
      if (strong) strong.textContent = t(curLoc, 'cs.pickerLocalFallback');
      if (small) small.textContent = t(curLoc, 'cs.pickerLocalFallbackSub');
      localBtn.onclick = triggerLocalFallback;
      sideEl.appendChild(localBtn);
    }

    for (const st of remoteStorages) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `savu-custom-st-btn${st.id === currentStorage.id ? ' active' : ''}`;
      btn.innerHTML = `${renderBrandBadgeHtml(st.brand)}<span class="savu-st-meta"><strong></strong><small></small></span>`;
      const strong = btn.querySelector('strong');
      const small = btn.querySelector('small');
      if (strong) strong.textContent = getStorageDisplayName(st, curLoc);
      if (small) small.textContent = st.defaultDir || '/';
      btn.onclick = () => {
        if (st.id === currentStorage.id) return;
        currentStorage = st;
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
    entry: WebDavEntry,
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
    if (entry.size !== undefined && entry.size > PICKER_THUMB_MAX_BYTES) return;

    const triggerLoad = () => {
      runPickerThumbTask(async () => {
        if (modalClosed || !thumbBox.isConnected) return;
        const res = await chrome.runtime
          .sendMessage({
            type: 'SAVU_WEBDAV_READ_FILE',
            payload: { storageId, path: entry.path },
          })
          .catch(() => null);
        if (modalClosed || !thumbBox.isConnected) return;
        if (res?.ok && res.base64) {
          const dataUrl = `data:${res.mime || 'image/png'};base64,${res.base64}`;
          if (pickerThumbCache.size >= 80) {
            const firstKey = pickerThumbCache.keys().next().value;
            if (firstKey) pickerThumbCache.delete(firstKey);
          }
          pickerThumbCache.set(cacheKey, dataUrl);
          applyImg(dataUrl);
        }
      }).catch(() => {});
    };

    if (typeof IntersectionObserver === 'undefined') {
      triggerLoad();
      return;
    }
    const obs = new IntersectionObserver(
      (obsEntries) => {
        if (obsEntries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          triggerLoad();
        }
      },
      { rootMargin: '80px' },
    );
    obs.observe(thumbBox);
  };

  const renderMain = () => {
    mainEl.innerHTML = '';

    // Breadcrumb bar + Refresh
    const crumbBar = document.createElement('div');
    crumbBar.className = 'savu-crumb-bar';

    const crumbsWrap = document.createElement('div');
    crumbsWrap.className = 'savu-crumbs';
    const parts = currentDir === '/' ? [] : currentDir.slice(1).split('/');
    const crumbList: Array<{ label: string; path: string }> = [
      { label: t(curLoc, 'tree.root'), path: '/' },
    ];
    let acc = '';
    for (const p of parts) {
      acc += `/${p}`;
      crumbList.push({ label: p, path: acc });
    }
    crumbList.forEach((c, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.innerHTML = SVG_CHEVRON_R;
        sep.style.cssText = 'display:inline-flex;color:#889c92;';
        crumbsWrap.appendChild(sep);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `savu-crumb-btn${idx === crumbList.length - 1 ? ' last' : ''}`;
      btn.textContent = c.label;
      btn.title = c.path;
      btn.onclick = () => loadDir(c.path);
      crumbsWrap.appendChild(btn);
    });

    const refreshBtn = document.createElement('button');
    refreshBtn.type = 'button';
    refreshBtn.className = 'savu-btn icon-only';
    refreshBtn.title = t(curLoc, 'common.refresh');
    refreshBtn.innerHTML = SVG_REFRESH;
    refreshBtn.onclick = () => loadDir(currentDir, true);

    crumbBar.append(crumbsWrap, refreshBtn);

    // Search bar (exact same styling as folder-save-modal.ts)
    const searchWrap = document.createElement('div');
    searchWrap.className = 'savu-tree-search-wrap';
    const searchIco = document.createElement('span');
    searchIco.className = 'savu-tree-search-ico';
    searchIco.innerHTML = SVG_SEARCH;
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.value = filterText;
    searchInput.placeholder = t(curLoc, 'tree.searchPlaceholder');
    searchInput.oninput = () => {
      filterText = searchInput.value;
      renderList();
    };
    searchWrap.append(searchIco, searchInput);

    // Scrollable file & folder list
    const listScroll = document.createElement('div');
    listScroll.className = 'savu-tree-scroll';
    listScroll.addEventListener('wheel', (ev) => ev.stopPropagation(), { passive: true });

    const renderList = () => {
      listScroll.innerHTML = '';

      if (loading) {
        const box = document.createElement('div');
        box.style.cssText = 'padding:28px 12px;text-align:center;color:#4d5e56;font-size:12px;';
        box.textContent = t(curLoc, 'cs.pickerLoading', {
          storage: getStorageDisplayName(currentStorage, curLoc),
          dir: currentDir,
        });
        listScroll.appendChild(box);
        return;
      }

      if (loadError) {
        const errBox = document.createElement('div');
        errBox.style.cssText =
          'margin:8px;padding:10px 12px;border-left:3px solid #b91c1c;background:#fee2e2;color:#b91c1c;border-radius:8px;font-size:11.5px;';
        errBox.textContent = t(curLoc, 'cs.pickerReadFail', { error: loadError });
        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'savu-btn';
        retryBtn.style.cssText = 'margin-top:8px;padding:4px 10px;font-size:11px;';
        retryBtn.textContent = t(curLoc, 'common.retry');
        retryBtn.onclick = () => loadDir(currentDir, true);
        errBox.appendChild(document.createElement('br'));
        errBox.appendChild(retryBtn);
        listScroll.appendChild(errBox);
        return;
      }

      const entries = getCacheFor(currentStorage.id).get(currentDir) ?? [];
      const q = filterText.trim().toLowerCase();
      const filtered = q ? entries.filter((e) => e.name.toLowerCase().includes(q)) : entries;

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
            selectedEntry = entry;
            updateFooter();
            listScroll.querySelectorAll('.savu-tree-row.selected').forEach((el) => {
              el.classList.remove('selected');
            });
            row.classList.add('selected');
          };
          row.ondblclick = () => {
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
  loadDir(currentDir);
}
