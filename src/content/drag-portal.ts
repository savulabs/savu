import { t } from '../lib/i18n';
import { buildImageCandidate, isEligibleHoverImage } from '../lib/media/media-detector';
import { deliverFilesAtDropPoint } from '../lib/media/upload-anchor';
import type { MediaCandidate } from '../lib/types';
import type { ContentCtx } from './context';
import {
  applyScaledDragImage,
  bindDropZoneFeedback,
  findImageUnderPoint,
  SAVU_MARK_SVG,
} from './dom-utils';
import { openCustomFolderSaveModal } from './folder-save-modal';

export interface SidebarDragPayload {
  storageId: string;
  storageName: string;
  path: string;
  name: string;
  mime?: string;
}

export interface DragPortalController {
  closeDragDock: (force?: boolean) => void;
  setActiveSidebarDrag: (payload: SidebarDragPayload) => void;
  clearSidebarDragOverlay: () => void;
}

export function createDragPortalController(
  ctx: ContentCtx,
  deps: {
    shadow: ShadowRoot;
    isDisabledOnCurrentPage: () => boolean;
  },
): DragPortalController {
  let draggingCandidate: MediaCandidate | null = null;
  let dockCloseTimer: number | null = null;
  let dockAbsorbing = false;

  // Compact Centered Glassmorphic Drop Portal (with animated rim, radar rings & absorb feedback)
  function openDragDock() {
    if (dockCloseTimer) {
      window.clearTimeout(dockCloseTimer);
      dockCloseTimer = null;
    }
    dockAbsorbing = false;

    const curLoc = ctx.loc();
    const targets = ctx.getAllWritableTargets();
    const primary = targets[0];

    // Up to 5 favorite project folder quick-drop slots; if fewer than 5 favorites, pad with up to 2 other storages
    const favTargets = targets.filter((item) => Boolean(item.target.favoriteLabel)).slice(0, 5);
    const otherStorages = targets.filter(
      (item, idx) => idx > 0 && !item.target.favoriteLabel,
    );
    const quickOthers = favTargets.length > 0 ? favTargets : otherStorages.slice(0, 2);

    ctx.dragDockEl.innerHTML = '';

    const card = document.createElement('div');
    card.className = 'savu-drag-card';

    const syncCardHot = () => {
      const hasOver = Boolean(card.querySelector('.over'));
      card.classList.toggle('hot', hasOver);
    };

    const closeWithAbsorb = () => {
      dockAbsorbing = true;
      draggingCandidate = null;
      card.classList.add('dropped');
      dockCloseTimer = window.setTimeout(() => {
        dockCloseTimer = null;
        dockAbsorbing = false;
        ctx.dragDockEl.classList.remove('visible');
      }, 190);
    };

    if (primary) {
      const primaryZone = document.createElement('div');
      primaryZone.className = 'savu-drop-primary';

      const beacon = document.createElement('div');
      beacon.className = 'savu-drop-beacon';

      const ring1 = document.createElement('span');
      ring1.className = 'savu-drop-ring';
      const ring2 = document.createElement('span');
      ring2.className = 'savu-drop-ring r2';

      const brand = document.createElement('div');
      brand.className = 'savu-drop-brand';
      brand.innerHTML = SAVU_MARK_SVG;

      beacon.append(ring1, ring2, brand);

      const titleEl = document.createElement('div');
      titleEl.className = 'savu-drop-title';
      titleEl.textContent = t(curLoc, 'cs.dockDropTitle');

      const targetEl = document.createElement('div');
      targetEl.className = 'savu-drop-target';
      targetEl.textContent = `${primary.label.replace(/^●\s*/, '')} · ${primary.sub}`;

      primaryZone.append(beacon, titleEl, targetEl);

      if (draggingCandidate?.width && draggingCandidate?.height) {
        const metaEl = document.createElement('div');
        metaEl.className = 'savu-drop-meta';
        metaEl.textContent = `${draggingCandidate.width} × ${draggingCandidate.height}`;
        primaryZone.appendChild(metaEl);
      }

      bindDropZoneFeedback(
        primaryZone,
        (over) => {
          titleEl.textContent = t(curLoc, over ? 'cs.dockDropActive' : 'cs.dockDropTitle');
          syncCardHot();
        },
        () => {
          if (draggingCandidate) ctx.saveCandidate(draggingCandidate, primary.target, 'drag');
          closeWithAbsorb();
        },
      );
      card.appendChild(primaryZone);
    }

    const pillsWrap = document.createElement('div');
    pillsWrap.className = 'savu-drop-pills';

    for (const item of quickOthers) {
      const tile = document.createElement('div');
      tile.className = 'savu-drop-tile';
      const labelSpan = document.createElement('span');
      labelSpan.textContent = item.label;
      const subSpan = document.createElement('span');
      subSpan.className = 'savu-drop-tile-sub';
      subSpan.textContent = item.sub;
      tile.append(labelSpan, subSpan);
      bindDropZoneFeedback(
        tile,
        () => syncCardHot(),
        () => {
          if (draggingCandidate) ctx.saveCandidate(draggingCandidate, item.target, 'drag');
          closeWithAbsorb();
        },
      );
      pillsWrap.appendChild(tile);
    }

    const moreTile = document.createElement('div');
    moreTile.className = 'savu-drop-tile';
    const moreSpan = document.createElement('span');
    moreSpan.textContent = `📁 ${t(curLoc, 'cs.dockCustomDir')}`;
    moreTile.appendChild(moreSpan);
    bindDropZoneFeedback(
      moreTile,
      () => syncCardHot(),
      () => {
        const cand = draggingCandidate;
        closeDragDock(true);
        if (cand) openCustomFolderSaveModal(ctx, cand, 'drag');
      },
    );
    pillsWrap.appendChild(moreTile);

    const hintEl = document.createElement('div');
    hintEl.className = 'savu-drop-hint';
    hintEl.textContent = t(curLoc, 'cs.dockCancelHint');

    card.append(pillsWrap, hintEl);
    ctx.dragDockEl.appendChild(card);
    ctx.dragDockEl.classList.add('visible');
  }

  function closeDragDock(force = false) {
    if (dockAbsorbing && !force) return;
    if (dockCloseTimer) {
      window.clearTimeout(dockCloseTimer);
      dockCloseTimer = null;
    }
    dockAbsorbing = false;
    ctx.dragDockEl.classList.remove('visible');
    draggingCandidate = null;
  }

  document.addEventListener(
    'dragstart',
    (e) => {
      const cached = ctx.getCached();
      const target = e.target;
      const minW = cached?.settings.hoverMinWidth ?? 120;
      const minH = cached?.settings.hoverMinHeight ?? 120;
      const img =
        target instanceof HTMLImageElement
          ? target
          : (target instanceof Element ? target.querySelector('img') : null) ||
            findImageUnderPoint(ctx.hostEl, e.clientX, e.clientY, target, minW, minH);
      if (!img) return;
      if (!isEligibleHoverImage(img, minW, minH)) return;
      const cand = buildImageCandidate(img, cached?.settings);
      if (!cand) return;
      // Always record the dragged image for Side Panel folder drop targets
      try {
        chrome.runtime
          .sendMessage({
            type: 'SAVU_DRAG_CANDIDATE_START',
            payload: { candidate: cand, pageUrl: location.href, pageTitle: document.title },
          })
          .catch(() => {});
      } catch {
        // ignore invalidated context
      }
      if (!cached?.settings.dragEnabled || deps.isDisabledOnCurrentPage()) return;
      draggingCandidate = cand;
      ctx.hideHover();
      applyScaledDragImage(e, img);
      // Open on the next animation frame so the centered backdrop never disrupts dragstart capture
      window.requestAnimationFrame(() => {
        if (draggingCandidate === cand) openDragDock();
      });
    },
    { capture: true, signal: ctx.sig },
  );
  document.addEventListener('dragend', () => closeDragDock(), { capture: true, signal: ctx.sig });
  document.addEventListener(
    'dragleave',
    (e) => {
      // When the user drags across the window boundary into the Side Panel, close the in-page dock cleanly
      if (e.relatedTarget === null && ctx.dragDockEl.classList.contains('visible')) {
        closeDragDock();
      }
    },
    { capture: true, signal: ctx.sig },
  );
  window.addEventListener(
    'blur',
    () => {
      if (ctx.dragDockEl.classList.contains('visible')) closeDragDock();
    },
    { signal: ctx.sig },
  );

  // Receive files dragged FROM the Savu Side Panel Remote Files folder tree into the webpage
  let activeSidebarDrag: SidebarDragPayload | null = null;
  const sidebarDropBadge = document.createElement('div');
  sidebarDropBadge.style.cssText =
    'position:fixed;z-index:2147483646;pointer-events:none;display:none;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:#176249;color:#ffffff;font-size:12px;font-weight:700;box-shadow:0 10px 26px rgba(10,30,22,0.34);border:1px solid rgba(52,211,153,0.45);white-space:nowrap;max-width:280px;overflow:hidden;text-overflow:ellipsis;';
  deps.shadow.appendChild(sidebarDropBadge);

  function clearSidebarDragOverlay() {
    activeSidebarDrag = null;
    sidebarDropBadge.style.display = 'none';
  }

  window.addEventListener(
    'dragover',
    (e) => {
      if (!activeSidebarDrag) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
      sidebarDropBadge.textContent = t(ctx.loc(), 'cs.dropUploadHint', {
        file: activeSidebarDrag.name,
      });
      sidebarDropBadge.style.display = 'inline-flex';
      const left = Math.min(window.innerWidth - 220, Math.max(12, e.clientX + 16));
      const top = Math.min(window.innerHeight - 44, Math.max(12, e.clientY + 16));
      sidebarDropBadge.style.left = `${left}px`;
      sidebarDropBadge.style.top = `${top}px`;
    },
    { capture: true, signal: ctx.sig },
  );

  window.addEventListener(
    'drop',
    (e) => {
      if (!activeSidebarDrag) return;
      const dragging = activeSidebarDrag;
      e.preventDefault();
      e.stopPropagation();
      const dropTarget = document.elementFromPoint(e.clientX, e.clientY);
      clearSidebarDragOverlay();
      ctx.showToast(
        t(ctx.loc(), 'browser.readingFile', {
          storage: dragging.storageName,
          file: dragging.name,
        }),
      );
      chrome.runtime
        .sendMessage({ type: 'SAVU_CONSUME_SIDEBAR_DRAG' })
        .then((res) => {
          if (!res?.ok || !res.file) {
            ctx.showToast(
              t(ctx.loc(), 'browser.readFail', {
                error: res?.error || t(ctx.loc(), 'common.unknownError'),
              }),
            );
            return;
          }
          const delivered = deliverFilesAtDropPoint(dropTarget, [res.file]);
          if (delivered.ok) {
            ctx.showToast(t(ctx.loc(), 'cs.pickerDeliverOk', { file: dragging.name }));
          } else {
            ctx.showToast(delivered.error || t(ctx.loc(), 'cs.pickerDeliverFail'));
          }
        })
        .catch(() => {
          ctx.showToast(t(ctx.loc(), 'cs.pickerDeliverFail'));
        });
    },
    { capture: true, signal: ctx.sig },
  );

  return {
    closeDragDock,
    setActiveSidebarDrag(payload) {
      activeSidebarDrag = payload;
    },
    clearSidebarDragOverlay,
  };
}
