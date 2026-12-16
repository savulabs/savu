import { isRemoteStorageProfile } from '../lib/cloud/registry';
import { isIgnoredRemoteEntry, sanitizeFilename } from '../lib/filename';
import { getStorageDisplayName, t } from '../lib/i18n';
import type { MediaCandidate, SaveTarget, StorageProfile, WebDavEntry } from '../lib/types';
import type { ContentCtx } from './context';
import {
  renderBrandBadgeHtml,
  SVG_CHECK,
  SVG_CHEVRON_D,
  SVG_CHEVRON_R,
  SVG_FOLDER,
  SVG_FOLDER_OPEN,
  SVG_FOLDER_PLUS,
  SVG_REFRESH,
  SVG_SEARCH,
} from './dom-utils';

export async function openCustomFolderSaveModal(
  ctx: ContentCtx,
  cand: MediaCandidate,
  entryPoint: 'drag' | 'hover' = 'drag',
) {
  await ctx.refreshState();
  const curLoc = ctx.loc();
  const cached = ctx.getCached();
  const writableStorages = (cached?.storages ?? []).filter((s) => !s.readOnly);
  if (writableStorages.length === 0) {
    ctx.showToast(t(curLoc, 'filesTab.noRemoteStorages'));
    return;
  }

  const defaultSt = writableStorages.find((s) => s.isDefault) ?? writableStorages[0];
  let selectedStorage: StorageProfile = defaultSt;
  let selectedDir =
    defaultSt.kind === 'local' ? defaultSt.defaultDir || 'Savu' : defaultSt.defaultDir || '/';
  let useSystemSaveAs = false;
  let filenameValue = cand.filename || 'savu_media';
  let filterText = '';

  // Per-storage expandable folder tree state
  const childrenCache = new Map<string, Map<string, WebDavEntry[]>>();
  const expandedPaths = new Set<string>(['/']);
  const loadingPaths = new Set<string>();
  let loadError: string | null = null;
  let showInlineMkdir = false;
  let mkdirError: string | null = null;

  const normalizeDir = (d: string) => {
    const segs = (d || '')
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    return segs.length ? `/${segs.join('/')}` : '/';
  };

  const isRemoteStorage = (st: StorageProfile) => isRemoteStorageProfile(st);

  const getCacheFor = (storageId: string) => {
    let m = childrenCache.get(storageId);
    if (!m) {
      m = new Map();
      childrenCache.set(storageId, m);
    }
    return m;
  };

  // Lock background webpage scroll while modal is visible
  const prevHtmlOverflow = document.documentElement.style.overflow;
  const prevBodyOverflow = document.body?.style.overflow ?? '';
  document.documentElement.style.overflow = 'hidden';
  if (document.body) document.body.style.overflow = 'hidden';

  const onModalKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      closeModal();
    }
  };
  const closeModal = () => {
    ctx.modalMaskEl.classList.remove('visible');
    document.documentElement.style.overflow = prevHtmlOverflow;
    if (document.body) document.body.style.overflow = prevBodyOverflow;
    window.removeEventListener('keydown', onModalKey, true);
  };
  window.addEventListener('keydown', onModalKey, true);

  ctx.modalMaskEl.innerHTML = '';
  const modal = document.createElement('div');
  modal.className = 'savu-modal';
  modal.style.maxWidth = '660px';
  modal.style.borderRadius = '16px';

  const head = document.createElement('div');
  head.className = 'savu-modal-head';
  head.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px;">${SVG_FOLDER_OPEN}<span>${t(curLoc, 'cs.customModalTitle')}</span></span>`;
  const closeBtn = document.createElement('button');
  closeBtn.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  closeBtn.style.cssText =
    'display:grid;place-items:center;width:26px;height:26px;border-radius:6px;color:#4d5e56;';
  closeBtn.onclick = closeModal;
  head.appendChild(closeBtn);

  const split = document.createElement('div');
  split.className = 'savu-custom-split';

  const sideEl = document.createElement('div');
  sideEl.className = 'savu-custom-side';

  const mainEl = document.createElement('div');
  mainEl.className = 'savu-custom-main';

  split.append(sideEl, mainEl);

  const foot = document.createElement('div');
  foot.className = 'savu-custom-foot';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'savu-custom-name-input';
  nameInput.value = filenameValue;
  nameInput.placeholder = t(curLoc, 'cs.customFilenamePlaceholder');
  nameInput.oninput = () => {
    filenameValue = nameInput.value;
  };

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'savu-btn';
  cancelBtn.textContent = t(curLoc, 'common.cancel');
  cancelBtn.onclick = closeModal;

  const saveBtn = document.createElement('button');
  saveBtn.className = 'savu-btn primary';
  saveBtn.textContent = t(curLoc, 'cs.customSaveHere');
  saveBtn.onclick = () => {
    const finalName = sanitizeFilename(filenameValue.trim() || cand.filename);
    const dirToUse =
      selectedStorage.kind === 'local'
        ? useSystemSaveAs
          ? ''
          : selectedDir.trim().replace(/^\/+|\/+$/g, '')
        : normalizeDir(selectedDir);
    const target: SaveTarget = {
      storageId: selectedStorage.id,
      storageName: getStorageDisplayName(selectedStorage, curLoc),
      storageKind: selectedStorage.kind,
      storageBrand: selectedStorage.brand,
      dir: dirToUse,
      saveAsDialog: selectedStorage.kind === 'local' ? useSystemSaveAs : undefined,
    };
    closeModal();
    ctx.saveCandidate({ ...cand, filename: finalName }, target, entryPoint);
  };

  foot.append(nameInput, cancelBtn, saveBtn);
  modal.append(head, split, foot);
  ctx.modalMaskEl.appendChild(modal);
  ctx.modalMaskEl.onclick = (ev) => {
    if (ev.target === ctx.modalMaskEl) closeModal();
  };
  ctx.modalMaskEl.classList.add('visible');

  const loadFolder = async (storage: StorageProfile, dirPath: string, force = false) => {
    const clean = normalizeDir(dirPath);
    const cache = getCacheFor(storage.id);
    if (!force && cache.has(clean)) return;
    loadingPaths.add(clean);
    if (clean === '/') loadError = null;
    renderMain();
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'SAVU_WEBDAV_LIST',
        payload: { storageId: storage.id, dir: clean },
      });
      if (!res?.ok) {
        if (clean === '/') loadError = res?.error || t(curLoc, 'common.unknownError');
        else ctx.showToast(res?.error || t(curLoc, 'common.unknownError'));
        return;
      }
      const dirs = ((res.entries || []) as WebDavEntry[]).filter(
        (e) => e.isDir && !isIgnoredRemoteEntry(e.name),
      );
      cache.set(clean, dirs);
    } catch (err) {
      if (clean === '/') loadError = err instanceof Error ? err.message : String(err);
    } finally {
      loadingPaths.delete(clean);
      renderMain();
    }
  };

  const renderSidebar = () => {
    sideEl.innerHTML = '';
    for (const st of writableStorages) {
      const btn = document.createElement('button');
      btn.className = `savu-custom-st-btn${st.id === selectedStorage.id ? ' active' : ''}`;
      btn.innerHTML = `${renderBrandBadgeHtml(st.brand)}<span class="savu-st-meta"><strong></strong><small></small></span>`;
      const strong = btn.querySelector('strong');
      const small = btn.querySelector('small');
      if (strong) strong.textContent = getStorageDisplayName(st, curLoc);
      if (small) small.textContent = st.defaultDir || '/';
      btn.onclick = () => {
        selectedStorage = st;
        selectedDir =
          st.kind === 'local' ? st.defaultDir || 'Savu' : normalizeDir(st.defaultDir || '/');
        useSystemSaveAs = false;
        showInlineMkdir = false;
        mkdirError = null;
        loadError = null;
        filterText = '';
        expandedPaths.clear();
        expandedPaths.add('/');
        renderSidebar();
        renderMain();
        if (isRemoteStorage(st)) {
          loadFolder(st, '/');
        }
      };
      sideEl.appendChild(btn);
    }
  };

  const renderMain = () => {
    // Preserve scroll position across re-renders
    const prevScrollTop = mainEl.querySelector('.savu-tree-scroll')?.scrollTop ?? 0;
    mainEl.innerHTML = '';

    if (!isRemoteStorage(selectedStorage)) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'padding:18px;display:flex;flex-direction:column;gap:12px;';

      const hint = document.createElement('div');
      hint.style.cssText =
        'display:flex;align-items:center;gap:6px;font-size:12px;color:#4d5e56;font-weight:600;';
      hint.innerHTML = `${SVG_FOLDER}<span>${t(curLoc, 'favModal.localDirHint')}</span>`;

      const dirInput = document.createElement('input');
      dirInput.type = 'text';
      dirInput.className = 'savu-custom-name-input';
      dirInput.style.fontFamily = 'ui-monospace, Menlo, monospace';
      dirInput.value = selectedDir;
      dirInput.disabled = useSystemSaveAs;
      dirInput.placeholder = 'Savu';
      dirInput.oninput = () => {
        selectedDir = dirInput.value;
      };

      const saveAsLabel = document.createElement('label');
      saveAsLabel.style.cssText =
        'display:flex;align-items:center;gap:8px;font-size:12px;color:#17251f;cursor:pointer;font-weight:600;';
      const saveAsCb = document.createElement('input');
      saveAsCb.type = 'checkbox';
      saveAsCb.checked = useSystemSaveAs;
      saveAsCb.onchange = () => {
        useSystemSaveAs = saveAsCb.checked;
        dirInput.disabled = useSystemSaveAs;
      };
      saveAsLabel.append(saveAsCb, document.createTextNode(t(curLoc, 'cs.systemSaveAs')));

      wrap.append(hint, dirInput, saveAsLabel);
      mainEl.appendChild(wrap);
      return;
    }

    const currentNorm = normalizeDir(selectedDir);
    const cache = getCacheFor(selectedStorage.id);

    // Breadcrumb bar + Refresh + New Folder toggle
    const crumbBar = document.createElement('div');
    crumbBar.className = 'savu-crumb-bar';

    const crumbsWrap = document.createElement('div');
    crumbsWrap.className = 'savu-crumbs';
    const parts = currentNorm === '/' ? [] : currentNorm.slice(1).split('/');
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
      btn.className = `savu-crumb-btn${idx === crumbList.length - 1 ? ' last' : ''}`;
      btn.textContent = c.label;
      btn.title = c.path;
      btn.onclick = () => {
        selectedDir = c.path;
        expandedPaths.add(c.path);
        renderMain();
        loadFolder(selectedStorage, c.path);
      };
      crumbsWrap.appendChild(btn);
    });

    const actionsWrap = document.createElement('div');
    actionsWrap.style.cssText = 'display:flex;align-items:center;gap:5px;flex:none;';

    const refreshBtn = document.createElement('button');
    refreshBtn.className = 'savu-btn icon-only';
    refreshBtn.title = t(curLoc, 'common.refresh');
    refreshBtn.innerHTML = SVG_REFRESH;
    refreshBtn.onclick = () => loadFolder(selectedStorage, currentNorm, true);

    const mkdirToggle = document.createElement('button');
    mkdirToggle.className = `savu-btn sm${showInlineMkdir ? ' primary' : ''}`;
    mkdirToggle.innerHTML = `${SVG_FOLDER_PLUS}<span>${t(curLoc, 'dirPicker.newFolder')}</span>`;
    mkdirToggle.onclick = () => {
      showInlineMkdir = !showInlineMkdir;
      mkdirError = null;
      renderMain();
    };

    actionsWrap.append(refreshBtn, mkdirToggle);
    crumbBar.append(crumbsWrap, actionsWrap);
    mainEl.appendChild(crumbBar);

    // Search filter bar (matches FolderTree.tsx)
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
      renderTreeOnly();
    };
    searchWrap.append(searchIco, searchInput);
    mainEl.appendChild(searchWrap);

    // Inline New Folder input (Zero window.prompt)
    if (showInlineMkdir) {
      const mkBar = document.createElement('div');
      mkBar.className = 'savu-inline-mkdir';

      const mkLabel = document.createElement('div');
      mkLabel.style.cssText = 'font-size:10.5px;color:#4d5e56;';
      mkLabel.textContent = t(curLoc, 'tree.createUnder', { dir: currentNorm });

      const mkRow = document.createElement('div');
      mkRow.className = 'savu-inline-mkdir-row';

      const mkIcon = document.createElement('span');
      mkIcon.innerHTML = SVG_FOLDER;
      mkIcon.style.display = 'inline-flex';

      const mkInput = document.createElement('input');
      mkInput.type = 'text';
      mkInput.placeholder = t(curLoc, 'tree.newFolderPlaceholder');

      const mkOk = document.createElement('button');
      mkOk.className = 'savu-btn sm primary';
      mkOk.innerHTML = `${SVG_CHECK}<span>${t(curLoc, 'tree.createBtn')}</span>`;

      const mkCancel = document.createElement('button');
      mkCancel.className = 'savu-btn sm';
      mkCancel.textContent = t(curLoc, 'common.cancel');

      const submitMkdir = async () => {
        const name = mkInput.value.trim();
        if (!name || /[/\\:*?"<>|]/.test(name) || name === '.' || name === '..') {
          mkdirError = t(curLoc, 'tree.folderNameInvalid');
          renderMain();
          return;
        }
        const fullPath = currentNorm === '/' ? `/${name}` : `${currentNorm}/${name}`;
        mkOk.disabled = true;
        const res = await chrome.runtime.sendMessage({
          type: 'SAVU_WEBDAV_MKDIR',
          payload: { storageId: selectedStorage.id, dir: fullPath },
        });
        if (!res?.ok) {
          mkdirError = res?.error || t(curLoc, 'common.unknownError');
          renderMain();
          return;
        }
        showInlineMkdir = false;
        mkdirError = null;
        selectedDir = fullPath;
        expandedPaths.add(currentNorm);
        await loadFolder(selectedStorage, currentNorm, true);
        ctx.showToast(t(curLoc, 'dirPicker.created', { name }));
      };

      mkOk.onclick = submitMkdir;
      mkCancel.onclick = () => {
        showInlineMkdir = false;
        mkdirError = null;
        renderMain();
      };
      mkInput.onkeydown = (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          submitMkdir();
        } else if (ev.key === 'Escape') {
          ev.stopPropagation();
          showInlineMkdir = false;
          mkdirError = null;
          renderMain();
        }
      };

      mkRow.append(mkIcon, mkInput, mkOk, mkCancel);
      mkBar.append(mkLabel, mkRow);
      if (mkdirError) {
        const errLine = document.createElement('div');
        errLine.style.cssText = 'font-size:10.5px;font-weight:600;color:#b91c1c;';
        errLine.textContent = mkdirError;
        mkBar.appendChild(errLine);
      }
      mainEl.appendChild(mkBar);
      window.setTimeout(() => mkInput.focus(), 10);
    }

    // Scrollable Expandable Folder Tree
    const scrollEl = document.createElement('div');
    scrollEl.className = 'savu-tree-scroll';
    mainEl.appendChild(scrollEl);

    const renderTreeOnly = () => {
      scrollEl.innerHTML = '';
      const q = filterText.trim().toLowerCase();

      // Root selectable row
      const rootRow = document.createElement('div');
      rootRow.className = `savu-tree-row${currentNorm === '/' ? ' selected' : ''}`;
      rootRow.innerHTML = `${SVG_FOLDER_OPEN}<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;">${t(curLoc, 'tree.root')}</span><span style="font-family:monospace;font-size:10px;color:#73877d;">/</span>`;
      rootRow.onclick = () => {
        selectedDir = '/';
        renderMain();
      };
      scrollEl.appendChild(rootRow);

      if (loadError) {
        const errBox = document.createElement('div');
        errBox.style.cssText =
          'margin:8px;padding:10px;border-radius:8px;border-left:4px solid #b91c1c;background:#fee2e2;color:#b91c1c;font-size:11.5px;';
        errBox.textContent = loadError;
        scrollEl.appendChild(errBox);
        return;
      }
      if (loadingPaths.has('/') && !cache.has('/')) {
        const loadingEl = document.createElement('div');
        loadingEl.style.cssText = 'padding:28px;text-align:center;font-size:12px;color:#5e7368;';
        loadingEl.textContent = t(curLoc, 'dirPicker.loading');
        scrollEl.appendChild(loadingEl);
        return;
      }

      let renderedCount = 0;
      const renderChildren = (parentPath: string, depth: number) => {
        const kids = cache.get(parentPath) ?? [];
        for (const entry of kids) {
          const p = normalizeDir(entry.path);
          const isExp = expandedPaths.has(p);
          const isLoad = loadingPaths.has(p);
          const matches = !q || entry.name.toLowerCase().includes(q) || p.toLowerCase().includes(q);

          if (matches) {
            renderedCount++;
            const row = document.createElement('div');
            row.className = `savu-tree-row${currentNorm === p ? ' selected' : ''}`;
            row.style.paddingLeft = `${10 + depth * 18}px`;

            const toggle = document.createElement('button');
            toggle.className = 'savu-tree-toggle';
            toggle.innerHTML = isLoad
              ? '<span style="font-size:10px;">…</span>'
              : isExp
                ? SVG_CHEVRON_D
                : SVG_CHEVRON_R;
            toggle.onclick = (ev) => {
              ev.stopPropagation();
              if (isExp) {
                expandedPaths.delete(p);
                renderMain();
              } else {
                expandedPaths.add(p);
                renderMain();
                loadFolder(selectedStorage, p);
              }
            };

            const ico = document.createElement('span');
            ico.innerHTML = isExp ? SVG_FOLDER_OPEN : SVG_FOLDER;
            ico.style.display = 'inline-flex';

            const lbl = document.createElement('span');
            lbl.textContent = entry.name;
            lbl.style.cssText =
              'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';

            row.append(toggle, ico, lbl);
            row.onclick = () => {
              selectedDir = p;
              renderMain();
            };
            row.ondblclick = () => {
              if (isExp) {
                expandedPaths.delete(p);
                renderMain();
              } else {
                expandedPaths.add(p);
                renderMain();
                loadFolder(selectedStorage, p);
              }
            };
            scrollEl.appendChild(row);
          }

          if (isExp) {
            renderChildren(p, depth + 1);
          }
        }
      };

      renderChildren('/', 1);
      if ((cache.get('/') ?? []).length === 0) {
        const emptyEl = document.createElement('div');
        emptyEl.style.cssText = 'padding:18px;text-align:center;font-size:11.5px;color:#5e7368;';
        emptyEl.textContent = t(curLoc, 'dirPicker.empty');
        scrollEl.appendChild(emptyEl);
      } else if (q && renderedCount === 0) {
        const emptyEl = document.createElement('div');
        emptyEl.style.cssText = 'padding:18px;text-align:center;font-size:11.5px;color:#5e7368;';
        emptyEl.textContent = t(curLoc, 'tree.noMatches');
        scrollEl.appendChild(emptyEl);
      }
    };

    renderTreeOnly();
    if (prevScrollTop > 0) {
      scrollEl.scrollTop = prevScrollTop;
    }
  };

  renderSidebar();
  renderMain();
  if (isRemoteStorage(selectedStorage)) {
    loadFolder(selectedStorage, '/');
  }
}
