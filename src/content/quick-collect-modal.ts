import {
  extractOriginalUrlStem,
  formatMediaFilename,
  normalizeMediaUrl,
} from '../lib/filename';
import { t } from '../lib/i18n';
import { extractPageContext } from '../lib/media/context-extractor';
import { scanPageMedia } from '../lib/media/media-detector';
import type { MediaCandidate, SaveRecord } from '../lib/types';
import type { ContentCtx } from './context';

// In-page Quick Collect Modal (Triggered by Right-Click Context Menu)
export async function openInPageQuickCollectModal(ctx: ContentCtx) {
  await ctx.refreshState();
  const curLoc = ctx.loc();
  const cached = ctx.getCached();
  const minW = cached?.settings.hoverMinWidth ?? 120;
  const minH = cached?.settings.hoverMinHeight ?? 120;
  const domItems = scanPageMedia({
    minWidth: minW,
    minHeight: minH,
    includeSmall: false,
    namingSettings: cached?.settings,
  });
  const sniffedItems = await ctx.getSniffedForSelf();
  const pageContext = extractPageContext(document, location.href);
  const seenUrls = new Set(domItems.map((i) => normalizeMediaUrl(i.url)));
  const items: MediaCandidate[] = [...domItems];
  for (const s of sniffedItems) {
    const key = normalizeMediaUrl(s.url);
    if (!seenUrls.has(key)) {
      seenUrls.add(key);
      const origStem = s.originalNameHint || extractOriginalUrlStem(s.url);
      const extMatch = s.filename.match(/\.([a-z0-9]{2,5})$/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : s.kind === 'audio' ? 'mp3' : 'mp4';
      items.push({
        ...s,
        filename: formatMediaFilename(
          {
            url: s.url,
            kind: s.kind,
            ext,
            titleHint: pageContext.title || s.titleHint,
            authorHint: pageContext.author || s.authorHint,
            pageUrl: location.href,
            pageTitle: document.title,
            originalNameHint: origStem,
            resolution: s.height ? `${s.height}P` : undefined,
            titleIsPageFallback: pageContext.titleIsPageFallback,
          },
          cached?.settings,
        ),
        titleHint: pageContext.title || s.titleHint,
        authorHint: pageContext.author || s.authorHint,
        originalNameHint: origStem || undefined,
      });
    }
  }

  const selected = new Set<string>();
  let filter: 'all' | 'image' | 'video' | 'audio' = 'all';

  ctx.modalMaskEl.innerHTML = '';
  const closeModal = () => {
    ctx.modalMaskEl.classList.remove('visible');
    window.removeEventListener('keydown', onModalEsc, true);
  };
  const onModalEsc = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      closeModal();
    }
  };
  ctx.modalMaskEl.onclick = (ev) => {
    if (ev.target === ctx.modalMaskEl) closeModal();
  };
  window.addEventListener('keydown', onModalEsc, true);

  const modal = document.createElement('div');
  modal.className = 'savu-modal';
  modal.onclick = (ev) => ev.stopPropagation();

  const head = document.createElement('div');
  head.className = 'savu-modal-head';
  const headTitle = document.createElement('span');
  headTitle.textContent = t(curLoc, 'cs.quickCollectTitle', { count: items.length });
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '✕';
  closeBtn.onclick = closeModal;
  head.append(headTitle, closeBtn);

  const body = document.createElement('div');
  body.className = 'savu-modal-body';

  const bar = document.createElement('div');
  bar.className = 'savu-qc-bar';
  const tabsWrap = document.createElement('div');
  tabsWrap.className = 'savu-qc-tabs';
  const btnSelectAll = document.createElement('button');
  btnSelectAll.type = 'button';
  btnSelectAll.className = 'savu-btn-secondary';

  const grid = document.createElement('div');
  grid.className = 'savu-qc-grid';

  const foot = document.createElement('div');
  foot.className = 'savu-modal-foot';
  foot.style.cssText = 'flex-wrap:wrap;gap:8px;justify-content:space-between;';
  const countSpan = document.createElement('span');
  countSpan.style.cssText = 'font-size:12px;color:#4d5e56;white-space:nowrap;';

  const targets = ctx.getAllWritableTargets();
  const targetWrap = document.createElement('div');
  targetWrap.style.cssText = 'display:flex;align-items:center;gap:6px;flex:1;min-width:180px;max-width:340px;';
  const targetLabel = document.createElement('span');
  targetLabel.style.cssText = 'font-size:11.5px;color:#4d5e56;font-weight:600;white-space:nowrap;';
  targetLabel.textContent = t(curLoc, 'vc.targetLabel');
  const targetSelect = document.createElement('select');
  targetSelect.className = 'savu-vc-select';
  targetSelect.style.cssText = 'flex:1;min-width:0;padding:5px 8px;font-size:12px;';
  targets.forEach((item, idx) => {
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = `${item.label.replace(/^●\s*/, '')} · ${item.sub}`;
    targetSelect.appendChild(opt);
  });
  targetSelect.value = '0';
  targetWrap.append(targetLabel, targetSelect);

  const btnGroup = document.createElement('div');
  btnGroup.style.cssText = 'display:flex;align-items:center;gap:8px;flex:none;';
  const btnSave = document.createElement('button');
  btnSave.type = 'button';
  btnSave.className = 'savu-btn-primary';
  btnSave.textContent = t(curLoc, 'cs.quickCollectSave');

  const tabButtons = new Map<'all' | 'image' | 'video' | 'audio', HTMLButtonElement>();
  const countsByKind = {
    all: items.length,
    image: items.filter((i) => i.kind === 'image').length,
    video: items.filter((i) => i.kind === 'video').length,
    audio: items.filter((i) => i.kind === 'audio').length,
  };

  const render = () => {
    for (const [k, btn] of tabButtons.entries()) {
      btn.classList.toggle('active', filter === k);
    }

    const list = filter === 'all' ? items : items.filter((i) => i.kind === filter);
    grid.innerHTML = '';

    const allVisibleSelected = list.length > 0 && list.every((i) => selected.has(i.id));
    btnSelectAll.style.display = list.length > 0 ? '' : 'none';
    btnSelectAll.textContent = allVisibleSelected
      ? t(curLoc, 'common.clear')
      : t(curLoc, 'collect.selectAll');

    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'savu-qc-empty';
      const icon = document.createElement('div');
      icon.style.fontSize = '22px';
      icon.textContent = '🗂️';
      const msg = document.createElement('div');
      msg.style.fontWeight = '600';
      msg.textContent = t(curLoc, 'cs.quickCollectEmpty');
      empty.append(icon, msg);
      grid.appendChild(empty);
    } else {
      for (const item of list) {
        const card = document.createElement('div');
        card.className = `savu-qc-card ${selected.has(item.id) ? 'sel' : ''}`;
        const saved = ctx.getSavedRecordsForUrl(item.url).length > 0;
        card.innerHTML = `
          <div class="savu-qc-thumb">
            ${item.previewUrl ? `<img src="${item.previewUrl}" loading="lazy"/>` : `<strong>${item.format}</strong>`}
            ${saved ? `<span style="position:absolute;left:6px;bottom:6px;background:#16a34a;color:#fff;font-size:10px;padding:1px 5px;border-radius:4px;font-weight:700;">${t(curLoc, 'collect.savedHere')}</span>` : ''}
          </div>
          <div class="savu-qc-meta">
            <div class="savu-qc-name"></div>
            <div style="color:#4d5e56;font-size:10px;">${item.format}${item.width ? ` · ${item.width}×${item.height}` : ''}</div>
          </div>
        `;
        const nameEl = card.querySelector('.savu-qc-name');
        if (nameEl) nameEl.textContent = item.filename;
        card.onclick = () => {
          if (selected.has(item.id)) selected.delete(item.id);
          else selected.add(item.id);
          render();
        };
        grid.appendChild(card);
      }
    }

    countSpan.textContent = t(curLoc, 'cs.quickCollectSelected', { count: selected.size });
    btnSave.disabled = selected.size === 0;
  };

  (['all', 'image', 'video', 'audio'] as const).forEach((k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'savu-qc-tab';
    const baseLabel =
      k === 'all'
        ? t(curLoc, 'collect.filterAll')
        : k === 'image'
          ? t(curLoc, 'collect.filterImage')
          : k === 'video'
            ? t(curLoc, 'collect.filterVideo')
            : t(curLoc, 'collect.filterAudio');
    b.textContent = `${baseLabel} (${countsByKind[k]})`;
    b.onclick = () => {
      filter = k;
      render();
    };
    tabButtons.set(k, b);
    tabsWrap.appendChild(b);
  });

  btnSelectAll.onclick = () => {
    const list = filter === 'all' ? items : items.filter((i) => i.kind === filter);
    const allVisibleSelected = list.length > 0 && list.every((i) => selected.has(i.id));
    if (allVisibleSelected) {
      for (const item of list) selected.delete(item.id);
    } else {
      for (const item of list) selected.add(item.id);
    }
    render();
  };

  bar.append(tabsWrap, btnSelectAll);

  btnSave.onclick = async () => {
    const chosenTarget = targets[Number(targetSelect.value)]?.target || ctx.getDefaultTarget();
    if (!chosenTarget || selected.size === 0) return;
    const picked = items.filter((i) => selected.has(i.id));
    closeModal();
    ctx.showToast(t(curLoc, 'cs.savingTo', { storage: chosenTarget.storageName }));
    const res = await chrome.runtime.sendMessage({
      type: 'SAVU_SAVE_BATCH',
      payload: {
        items: picked,
        target: chosenTarget,
        pageUrl: location.href,
        pageTitle: document.title,
        entryPoint: 'quick_modal',
      },
    });
    const okCount = (res?.results ?? []).filter((r: SaveRecord) => r.status === 'completed').length;
    ctx.showToast(
      res?.zipped
        ? t(curLoc, 'collect.batchZipped', { count: okCount })
        : t(curLoc, 'cs.quickCollectDone', {
            ok: okCount,
            total: picked.length,
            storage: chosenTarget.storageName,
          }),
    );
  };

  const btnClose = document.createElement('button');
  btnClose.type = 'button';
  btnClose.className = 'savu-btn-secondary';
  btnClose.textContent = t(curLoc, 'common.close');
  btnClose.onclick = closeModal;

  body.append(bar, grid);
  btnGroup.append(btnClose, btnSave);
  foot.append(countSpan, targetWrap, btnGroup);
  modal.append(head, body, foot);
  ctx.modalMaskEl.appendChild(modal);
  render();
  ctx.modalMaskEl.classList.add('visible');
}
