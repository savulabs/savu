import { normalizeMediaUrl } from '../lib/filename';
import { t } from '../lib/i18n';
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
  const domItems = scanPageMedia({ minWidth: minW, minHeight: minH, includeSmall: false });
  const sniffedItems = await ctx.getSniffedForSelf();
  const seenUrls = new Set(domItems.map((i) => normalizeMediaUrl(i.url)));
  const items: MediaCandidate[] = [...domItems];
  for (const s of sniffedItems) {
    const key = normalizeMediaUrl(s.url);
    if (!seenUrls.has(key)) {
      seenUrls.add(key);
      items.push(s);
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
  const countSpan = document.createElement('span');
  countSpan.style.cssText = 'margin-right:auto;font-size:12px;color:#4d5e56;';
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
    const def = ctx.getDefaultTarget();
    if (!def || selected.size === 0) return;
    const picked = items.filter((i) => selected.has(i.id));
    closeModal();
    ctx.showToast(t(curLoc, 'cs.savingTo', { storage: def.storageName }));
    const res = await chrome.runtime.sendMessage({
      type: 'SAVU_SAVE_BATCH',
      payload: {
        items: picked,
        target: def,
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
            storage: def.storageName,
          }),
    );
  };

  const btnClose = document.createElement('button');
  btnClose.type = 'button';
  btnClose.className = 'savu-btn-secondary';
  btnClose.textContent = t(curLoc, 'common.close');
  btnClose.onclick = closeModal;

  body.append(bar, grid);
  foot.append(countSpan, btnClose, btnSave);
  modal.append(head, body, foot);
  ctx.modalMaskEl.appendChild(modal);
  render();
  ctx.modalMaskEl.classList.add('visible');
}
