import { t } from '../lib/i18n';
import type { SaveTarget } from '../lib/types';
import type { ContentCtx } from './context';

export interface ScreenshotController {
  hideAllSavuOverlaysForCapture: () => void;
  prepareFullPage: () => {
    totalWidth: number;
    totalHeight: number;
    viewportWidth: number;
    viewportHeight: number;
    dpr: number;
  };
  scrollFullPageTile: (y: number, isFirst: boolean) => number;
  restoreFullPageState: () => void;
  startRegionCapture: (frozenDataUrl: string) => void;
}

function buildScreenshotFilename(suffix: string): string {
  const stem = (document.title || location.hostname || 'screenshot')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .trim()
    .slice(0, 48);
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`;
  return `${stem || 'screenshot'}_${suffix}_${stamp}.png`;
}

export function createScreenshotController(
  ctx: ContentCtx,
  deps: {
    uploadChipEl: HTMLButtonElement;
    syncFloatingShotWidget: () => void;
  },
): ScreenshotController {
  let activeShotCleanup: (() => void) | null = null;
  const fullPageSavedFixed: Array<{
    el: HTMLElement;
    prevVisibility: string;
    prevPriority: string;
  }> = [];
  let fullPageOrigScroll: { x: number; y: number } | null = null;

  function hideAllSavuOverlaysForCapture() {
    ctx.hideHover();
    ctx.menuEl.classList.remove('visible');
    deps.uploadChipEl.classList.remove('visible');
    ctx.closeDragDock(true);
    ctx.toastEl.classList.remove('visible');
    ctx.floatShotEl.classList.remove('visible');
  }

  function restoreFullPageState() {
    for (const item of fullPageSavedFixed) {
      if (item.prevVisibility) {
        item.el.style.setProperty('visibility', item.prevVisibility, item.prevPriority);
      } else {
        item.el.style.removeProperty('visibility');
      }
    }
    fullPageSavedFixed.length = 0;
    if (fullPageOrigScroll) {
      window.scrollTo({
        left: fullPageOrigScroll.x,
        top: fullPageOrigScroll.y,
        behavior: 'instant' as ScrollBehavior,
      });
      fullPageOrigScroll = null;
    }
    deps.syncFloatingShotWidget();
  }

  function hideStickyAndFixedForSubsequentTiles() {
    if (fullPageSavedFixed.length > 0) return;
    const all = document.querySelectorAll<HTMLElement>('*');
    for (const el of all) {
      if (el === ctx.hostEl || ctx.hostEl.contains(el)) continue;
      const pos = getComputedStyle(el).position;
      if (pos === 'fixed' || pos === 'sticky') {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && rect.height < window.innerHeight * 0.7) {
          fullPageSavedFixed.push({
            el,
            prevVisibility: el.style.getPropertyValue('visibility'),
            prevPriority: el.style.getPropertyPriority('visibility'),
          });
          el.style.setProperty('visibility', 'hidden', 'important');
        }
      }
    }
  }

  function prepareFullPage() {
    hideAllSavuOverlaysForCapture();
    fullPageOrigScroll = { x: window.scrollX, y: window.scrollY };
    const docEl = document.documentElement;
    const body = document.body;
    const totalHeight = Math.max(
      docEl.scrollHeight,
      body?.scrollHeight || 0,
      window.innerHeight,
    );
    const totalWidth = Math.max(window.innerWidth, docEl.clientWidth);
    return {
      totalWidth,
      totalHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      dpr: window.devicePixelRatio || 1,
    };
  }

  function scrollFullPageTile(y: number, isFirst: boolean): number {
    if (!isFirst) {
      hideStickyAndFixedForSubsequentTiles();
    }
    window.scrollTo({ left: 0, top: y, behavior: 'instant' as ScrollBehavior });
    return window.scrollY;
  }

  function startRegionCapture(frozenDataUrl: string) {
    activeShotCleanup?.();
    hideAllSavuOverlaysForCapture();

    const curLoc = ctx.loc();
    const shotOverlayEl = ctx.shotOverlayEl;
    shotOverlayEl.innerHTML = '';

    const bgImg = document.createElement('img');
    bgImg.className = 'savu-shot-bg';
    bgImg.src = frozenDataUrl;
    bgImg.draggable = false;

    const scrim = document.createElement('div');
    scrim.className = 'savu-shot-scrim';

    const banner = document.createElement('div');
    banner.className = 'savu-shot-banner';
    banner.textContent = t(curLoc, 'shot.regionHint');

    const box = document.createElement('div');
    box.className = 'savu-shot-box';
    const sizeBadge = document.createElement('div');
    sizeBadge.className = 'savu-shot-size';
    box.appendChild(sizeBadge);

    const bar = document.createElement('div');
    bar.className = 'savu-shot-bar';

    const targetPop = document.createElement('div');
    targetPop.className = 'savu-shot-pop';

    let startX = 0;
    let startY = 0;
    let isDragging = false;
    let selRect: { x: number; y: number; w: number; h: number } | null = null;

    const closeOverlay = () => {
      shotOverlayEl.classList.remove('visible');
      shotOverlayEl.innerHTML = '';
      window.removeEventListener('keydown', onKeyDown, true);
      activeShotCleanup = null;
      deps.syncFloatingShotWidget();
    };

    const renderCroppedDataUrl = (): { dataUrl: string; width: number; height: number } | null => {
      if (!selRect || selRect.w < 4 || selRect.h < 4) return null;
      const scaleX = (bgImg.naturalWidth || window.innerWidth) / window.innerWidth;
      const scaleY = (bgImg.naturalHeight || window.innerHeight) / window.innerHeight;
      const sx = Math.max(0, Math.round(selRect.x * scaleX));
      const sy = Math.max(0, Math.round(selRect.y * scaleY));
      const sw = Math.max(1, Math.round(selRect.w * scaleX));
      const sh = Math.max(1, Math.round(selRect.h * scaleY));
      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return null;
      ctx2d.drawImage(bgImg, sx, sy, sw, sh, 0, 0, sw, sh);
      return { dataUrl: canvas.toDataURL('image/png'), width: sw, height: sh };
    };

    const saveSelection = async (target?: SaveTarget) => {
      const cropped = renderCroppedDataUrl();
      if (!cropped) return;
      closeOverlay();
      const res = await chrome.runtime
        .sendMessage({
          type: 'SAVU_SAVE_SCREENSHOT',
          payload: {
            dataUrl: cropped.dataUrl,
            filename: buildScreenshotFilename('region'),
            pageUrl: location.href,
            pageTitle: document.title || location.hostname,
            target,
            entryPoint: 'screenshot',
            width: cropped.width,
            height: cropped.height,
          },
        })
        .catch(() => null);
      if (res?.ok) {
        ctx.showToast(
          t(ctx.loc(), 'shot.savedToast', {
            storage: res.record?.target?.storageName || t(ctx.loc(), 'common.localComputer'),
          }),
        );
      } else {
        ctx.showToast(
          t(ctx.loc(), 'shot.saveFailed', { error: res?.error || t(ctx.loc(), 'common.unknownError') }),
        );
      }
    };

    const copySelection = async () => {
      const cropped = renderCroppedDataUrl();
      if (!cropped) return;
      try {
        const resp = await fetch(cropped.dataUrl);
        const blob = await resp.blob();
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        closeOverlay();
        ctx.showToast(t(ctx.loc(), 'shot.copiedToast'));
      } catch {
        ctx.showToast(t(ctx.loc(), 'shot.copyFailed'));
      }
    };

    const btnSave = document.createElement('button');
    btnSave.type = 'button';
    btnSave.className = 'savu-shot-btn savu-shot-btn-primary';
    btnSave.textContent = `✓ ${t(curLoc, 'shot.saveDefault')}`;
    btnSave.onclick = (ev) => {
      ev.stopPropagation();
      saveSelection();
    };

    const btnSaveAs = document.createElement('button');
    btnSaveAs.type = 'button';
    btnSaveAs.className = 'savu-shot-btn savu-shot-btn-ghost';
    btnSaveAs.textContent = `📁 ${t(curLoc, 'shot.saveAs')}`;
    btnSaveAs.onclick = (ev) => {
      ev.stopPropagation();
      targetPop.innerHTML = '';
      const targets = ctx.getAllWritableTargets();
      for (const item of targets) {
        const opt = document.createElement('button');
        opt.type = 'button';
        opt.className = 'savu-shot-pop-item';
        const main = document.createElement('span');
        main.textContent = item.label;
        const sub = document.createElement('span');
        sub.className = 'savu-shot-pop-sub';
        sub.textContent = item.sub;
        opt.append(main, sub);
        opt.onclick = (e2) => {
          e2.stopPropagation();
          saveSelection(item.target);
        };
        targetPop.appendChild(opt);
      }
      const barRect = bar.getBoundingClientRect();
      const left = Math.min(window.innerWidth - 230, Math.max(12, barRect.left));
      const top =
        barRect.bottom + 250 > window.innerHeight
          ? Math.max(12, barRect.top - 220)
          : barRect.bottom + 6;
      targetPop.style.left = `${left}px`;
      targetPop.style.top = `${top}px`;
      targetPop.classList.toggle('visible');
    };

    const btnCopy = document.createElement('button');
    btnCopy.type = 'button';
    btnCopy.className = 'savu-shot-btn savu-shot-btn-ghost';
    btnCopy.textContent = `📋 ${t(curLoc, 'common.copy')}`;
    btnCopy.onclick = (ev) => {
      ev.stopPropagation();
      copySelection();
    };

    const btnRedo = document.createElement('button');
    btnRedo.type = 'button';
    btnRedo.className = 'savu-shot-btn savu-shot-btn-ghost';
    btnRedo.textContent = `↻ ${t(curLoc, 'shot.redo')}`;
    btnRedo.onclick = (ev) => {
      ev.stopPropagation();
      selRect = null;
      box.classList.remove('visible');
      bar.classList.remove('visible');
      targetPop.classList.remove('visible');
      scrim.style.display = 'block';
    };

    const btnCancel = document.createElement('button');
    btnCancel.type = 'button';
    btnCancel.className = 'savu-shot-btn savu-shot-btn-ghost';
    btnCancel.textContent = '✕';
    btnCancel.title = t(curLoc, 'common.cancel');
    btnCancel.onclick = (ev) => {
      ev.stopPropagation();
      closeOverlay();
    };

    bar.append(btnSave, btnSaveAs, btnCopy, btnRedo, btnCancel);

    const updateBoxVisual = (x: number, y: number, w: number, h: number) => {
      box.style.left = `${x}px`;
      box.style.top = `${y}px`;
      box.style.width = `${w}px`;
      box.style.height = `${h}px`;
      const scaleX = (bgImg.naturalWidth || window.innerWidth) / window.innerWidth;
      const scaleY = (bgImg.naturalHeight || window.innerHeight) / window.innerHeight;
      sizeBadge.textContent = `${Math.round(w * scaleX)} × ${Math.round(h * scaleY)}`;
      sizeBadge.style.top = y < 34 ? '6px' : '-28px';
      sizeBadge.style.left = y < 34 ? '6px' : '0';
    };

    const positionBar = (r: { x: number; y: number; w: number; h: number }) => {
      bar.classList.add('visible');
      const bw = bar.offsetWidth || 320;
      const bh = bar.offsetHeight || 42;
      const left = Math.min(window.innerWidth - bw - 12, Math.max(12, r.x + r.w - bw));
      const below = r.y + r.h + 10;
      const top = below + bh > window.innerHeight - 10 ? Math.max(12, r.y - bh - 10) : below;
      bar.style.left = `${left}px`;
      bar.style.top = `${top}px`;
    };

    shotOverlayEl.onmousedown = (ev) => {
      if (ev.button !== 0) return;
      const path = ev.composedPath();
      if (path.includes(bar) || path.includes(targetPop)) return;
      targetPop.classList.remove('visible');
      bar.classList.remove('visible');
      scrim.style.display = 'none';
      isDragging = true;
      startX = ev.clientX;
      startY = ev.clientY;
      selRect = { x: startX, y: startY, w: 0, h: 0 };
      box.classList.add('visible');
      updateBoxVisual(startX, startY, 0, 0);
    };

    shotOverlayEl.onmousemove = (ev) => {
      if (!isDragging) return;
      const x = Math.min(startX, ev.clientX);
      const y = Math.min(startY, ev.clientY);
      const w = Math.abs(ev.clientX - startX);
      const h = Math.abs(ev.clientY - startY);
      selRect = { x, y, w, h };
      updateBoxVisual(x, y, w, h);
    };

    shotOverlayEl.onmouseup = () => {
      if (!isDragging) return;
      isDragging = false;
      if (!selRect || selRect.w < 12 || selRect.h < 12) {
        selRect = null;
        box.classList.remove('visible');
        scrim.style.display = 'block';
        return;
      }
      positionBar(selRect);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        closeOverlay();
      } else if (ev.key === 'Enter' && selRect && selRect.w >= 12 && selRect.h >= 12) {
        ev.preventDefault();
        saveSelection();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    shotOverlayEl.append(bgImg, scrim, banner, box, bar, targetPop);
    shotOverlayEl.classList.add('visible');
    activeShotCleanup = closeOverlay;
  }

  return {
    hideAllSavuOverlaysForCapture,
    prepareFullPage,
    scrollFullPageTile,
    restoreFullPageState,
    startRegionCapture,
  };
}
