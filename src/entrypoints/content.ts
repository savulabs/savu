import { computePosition, flip, offset, shift } from '@floating-ui/dom';
import type { CachedState, ContentCtx } from '../content/context';
import {
  findImageUnderPoint,
  findVideoUnderPoint,
  MORE_DOTS_SVG,
  renderBrandBadgeHtml,
  SAVU_MARK_SVG,
  SVG_FOLDER_OPEN,
} from '../content/dom-utils';
import { createDragPortalController } from '../content/drag-portal';
import { openCustomFolderSaveModal } from '../content/folder-save-modal';
import { openInPageQuickCollectModal } from '../content/quick-collect-modal';
import { openInPageNasPicker } from '../content/reuse-modal';
import { createScreenshotController } from '../content/screenshot-crop';
import { SHADOW_STYLES } from '../content/styles';
import { openVideoConfirmModal } from '../content/video-modal';
import { isRemoteStorageProfile } from '../lib/cloud/registry';
import { normalizeMediaUrl } from '../lib/filename';
import { getStorageDisplayName, resolveLocale, setActiveRuntimeLocale, t } from '../lib/i18n';
import { captureStandaloneHtmlSnapshot } from '../lib/media/html-snapshot';
import { extractPageContext } from '../lib/media/context-extractor';
import {
  buildImageCandidate,
  getPageVideoPosterUrl,
  isEligibleHoverImage,
  resolveHoverVideoCandidates,
  scanPageMedia,
  type HoverVideoResolution,
} from '../lib/media/media-detector';
import {
  deliverFilesToInput,
  findUploadMatchForTarget,
  resolveUploadVisualAnchor,
  type UploadAnchorMatch,
} from '../lib/media/upload-anchor';
import type { MediaCandidate, SaveRecord, SaveTarget } from '../lib/types';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  main() {
    if (window.top !== window) return;

    // Clean up any stale instance left by a previous extension reload so open tabs keep working seamlessly
    const winAny = window as unknown as { __savuCleanup?: () => void };
    if (typeof winAny.__savuCleanup === 'function') {
      try {
        winAny.__savuCleanup();
      } catch {
        // ignore
      }
    }
    document.getElementById('savu-extension-root')?.remove();
    const ac = new AbortController();
    const sig = ac.signal;
    winAny.__savuCleanup = () => {
      ac.abort();
      document.getElementById('savu-extension-root')?.remove();
    };

    let cached: CachedState | null = null;
    let activeMediaEl: HTMLImageElement | HTMLVideoElement | null = null;
    let hoverShowTimer: number | null = null;
    let hoverHideTimer: number | null = null;
    let cachedSniffed: { ts: number; items: MediaCandidate[] } = { ts: 0, items: [] };
    let loadMoreRunning = false;

    let activeUploadMatch: UploadAnchorMatch | null = null;
    let uploadHideTimer: number | null = null;
    let uploadInterceptHookInjected = false;
    let bypassNextInputClick: HTMLInputElement | null = null;
    let floatingShotDismissedThisPage = false;
    let uploadPromptShownThisSession = false;
    let uploadPromptHideTimer: number | null = null;
    let uploadPromptHovering = false;

    const hostEl = document.createElement('div');
    hostEl.id = 'savu-extension-root';
    const shadow = hostEl.attachShadow({ mode: 'open' });
    const styleEl = document.createElement('style');
    styleEl.textContent = SHADOW_STYLES;
    shadow.appendChild(styleEl);

    const hoverEl = document.createElement('div');
    hoverEl.className = 'savu-hover';
    const menuEl = document.createElement('div');
    menuEl.className = 'savu-menu';
    const uploadChipEl = document.createElement('button');
    uploadChipEl.type = 'button';
    uploadChipEl.className = 'savu-upload-chip';
    const dragDockEl = document.createElement('div');
    dragDockEl.className = 'savu-drag-dock';
    const modalMaskEl = document.createElement('div');
    modalMaskEl.className = 'savu-modal-mask';
    const toastEl = document.createElement('div');
    toastEl.className = 'savu-toast';
    const uploadPromptEl = document.createElement('div');
    uploadPromptEl.className = 'savu-upload-prompt';
    const shotOverlayEl = document.createElement('div');
    shotOverlayEl.className = 'savu-shot-overlay';
    const floatShotEl = document.createElement('div');
    floatShotEl.className = 'savu-float-shot';

    const loc = () => {
      const resolved = resolveLocale(cached?.settings.language);
      setActiveRuntimeLocale(resolved);
      return resolved;
    };

    const syncUploadChipLabel = () => {
      uploadChipEl.innerHTML = `<span class="savu-s-dot" style="background:none;overflow:hidden;border-radius:5px;">${SAVU_MARK_SVG}</span><span>${t(loc(), 'cs.uploadChip')}</span>`;
    };
    syncUploadChipLabel();

    const triggerPageScreenshot = (mode: 'region' | 'visible' | 'fullpage') => {
      floatShotEl.classList.remove('open');
      chrome.runtime
        .sendMessage({ type: 'SAVU_CAPTURE_SCREENSHOT', payload: { mode } })
        .catch(() => {});
    };

    const syncFloatingShotWidget = () => {
      const enabled =
        !floatingShotDismissedThisPage &&
        Boolean(cached?.settings.floatingShotEnabled) &&
        !isDisabledOnCurrentPage() &&
        !document.fullscreenElement;
      if (!enabled) {
        floatShotEl.classList.remove('visible', 'open');
        return;
      }
      const curLoc = loc();
      floatShotEl.innerHTML = '';

      const menu = document.createElement('div');
      menu.className = 'savu-float-shot-menu';

      const items: Array<{ icon: string; label: string; onClick: () => void; muted?: boolean }> = [
        { icon: '✂️', label: t(curLoc, 'shot.region'), onClick: () => triggerPageScreenshot('region') },
        { icon: '🖼️', label: t(curLoc, 'shot.visible'), onClick: () => triggerPageScreenshot('visible') },
        { icon: '📜', label: t(curLoc, 'shot.fullpage'), onClick: () => triggerPageScreenshot('fullpage') },
        {
          icon: '🙈',
          label: t(curLoc, 'shot.hideFloatPage'),
          muted: true,
          onClick: () => {
            floatingShotDismissedThisPage = true;
            floatShotEl.classList.remove('visible', 'open');
          },
        },
      ];

      for (const it of items) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `savu-float-shot-item${it.muted ? ' muted' : ''}`;
        btn.textContent = `${it.icon} ${it.label}`;
        btn.onclick = (ev) => {
          ev.stopPropagation();
          it.onClick();
        };
        menu.appendChild(btn);
      }

      const pill = document.createElement('div');
      pill.className = 'savu-float-shot-pill';

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'savu-float-shot-main';
      mainBtn.title = t(curLoc, 'shot.floatTooltip');
      mainBtn.innerHTML = `<span class="savu-float-shot-logo">${SAVU_MARK_SVG}</span>`;
      mainBtn.onclick = (ev) => {
        ev.stopPropagation();
        triggerPageScreenshot('region');
      };

      const sep = document.createElement('span');
      sep.className = 'savu-float-shot-sep';

      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'savu-float-shot-more';
      moreBtn.title = t(curLoc, 'shot.moreTooltip');
      moreBtn.innerHTML = MORE_DOTS_SVG;
      moreBtn.onclick = (ev) => {
        ev.stopPropagation();
        floatShotEl.classList.toggle('open');
      };

      // Place More button on the LEFT so the Savu logo stays pinned at the right edge (0px shift on hover!)
      pill.append(moreBtn, sep, mainBtn);
      floatShotEl.append(menu, pill);
      floatShotEl.classList.add('visible');
    };

    document.addEventListener('fullscreenchange', () => syncFloatingShotWidget(), { signal: sig });
    document.addEventListener(
      'mousedown',
      (ev) => {
        if (!floatShotEl.classList.contains('open')) return;
        if (!ev.composedPath().includes(floatShotEl)) {
          floatShotEl.classList.remove('open');
        }
      },
      { capture: true, signal: sig },
    );
    document.addEventListener(
      'keydown',
      (ev) => {
        if (ev.key === 'Escape' && floatShotEl.classList.contains('open')) {
          floatShotEl.classList.remove('open');
        }
      },
      { signal: sig },
    );

    shadow.append(
      hoverEl,
      menuEl,
      uploadChipEl,
      dragDockEl,
      modalMaskEl,
      toastEl,
      uploadPromptEl,
      shotOverlayEl,
      floatShotEl,
    );
    document.documentElement.appendChild(hostEl);

    function currentPageKey(): string {
      return `${location.origin}${location.pathname}`;
    }

    let activeToastKey: string | null = null;
    function showToast(text: string, action?: () => void, actionLabel?: string, toastKey?: string) {
      if (toastKey && toastKey === activeToastKey && toastEl.classList.contains('visible')) {
        const existingSpan = toastEl.querySelector('span');
        if (existingSpan) {
          existingSpan.textContent = text;
          window.clearTimeout((toastEl as unknown as { _t?: number })._t);
          (toastEl as unknown as { _t?: number })._t = window.setTimeout(() => {
            toastEl.classList.remove('visible');
            activeToastKey = null;
          }, 4000);
          return;
        }
      }
      activeToastKey = toastKey ?? null;
      toastEl.innerHTML = '';
      const span = document.createElement('span');
      span.textContent = text;
      toastEl.appendChild(span);
      if (action) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'savu-toast-undo';
        btn.textContent = actionLabel || t(loc(), 'cs.undo');
        btn.onclick = (ev) => {
          ev.stopPropagation();
          toastEl.classList.remove('visible');
          activeToastKey = null;
          action();
        };
        toastEl.appendChild(btn);
      }
      toastEl.classList.add('visible');
      window.clearTimeout((toastEl as unknown as { _t?: number })._t);
      (toastEl as unknown as { _t?: number })._t = window.setTimeout(() => {
        toastEl.classList.remove('visible');
        activeToastKey = null;
      }, toastKey ? 4000 : 3200);
    }

    function isDisabledOnCurrentPage(): boolean {
      if (!cached) return false;
      const host = location.hostname.toLowerCase();
      if (cached.settings.blacklist.includes(host)) return true;
      if (cached.settings.disabledPages.includes(currentPageKey())) return true;
      return false;
    }

    function isUploadInterceptEnabledOnCurrentPage(): boolean {
      if (!cached) return false;
      if (isDisabledOnCurrentPage()) return false;
      const host = location.hostname.toLowerCase();
      if ((cached.settings.uploadInterceptHosts ?? []).includes(host)) return true;
      if ((cached.settings.uploadInterceptPages ?? []).includes(currentPageKey())) return true;
      return false;
    }

    function syncUploadInterceptHook() {
      const active = isUploadInterceptEnabledOnCurrentPage();
      if (active && !uploadInterceptHookInjected) {
        chrome.runtime
          .sendMessage({ type: 'SAVU_ENSURE_UPLOAD_INTERCEPT_HOOK' })
          .then((res) => {
            if (res?.ok) uploadInterceptHookInjected = true;
          })
          .catch(() => {});
      }
      window.dispatchEvent(
        new CustomEvent('savu-upload-intercept-state', { detail: { enabled: active } }),
      );
    }

    async function refreshState(): Promise<CachedState | null> {
      try {
        const res = await chrome.runtime.sendMessage({ type: 'SAVU_GET_STATE' });
        if (res?.ok) {
          cached = {
            storages: res.storages,
            favorites: res.favorites,
            settings: res.settings,
            records: res.records || [],
          };
          syncUploadChipLabel();
          syncUploadInterceptHook();
          syncFloatingShotWidget();
          return cached;
        }
      } catch {
        // ignore
      }
      return cached;
    }

    function getSavedRecordsForUrl(url: string): SaveRecord[] {
      if (!cached) return [];
      const norm = normalizeMediaUrl(url);
      return cached.records.filter(
        (r) =>
          r.status === 'completed' &&
          (r.normalizedSourceUrl === norm || normalizeMediaUrl(r.sourceUrl) === norm),
      );
    }

    function getDefaultTarget(): SaveTarget | null {
      if (!cached) return null;
      const def = cached.storages.find((s) => s.isDefault) ?? cached.storages[0];
      if (!def) return null;
      return {
        storageId: def.id,
        storageName: getStorageDisplayName(def, loc()),
        storageKind: def.kind,
        storageBrand: def.brand,
        dir: def.defaultDir,
      };
    }

    function getAllWritableTargets(): Array<{ label: string; sub: string; target: SaveTarget }> {
      if (!cached) return [];
      const curLoc = loc();
      const seen = new Set<string>();
      const list: Array<{ label: string; sub: string; target: SaveTarget }> = [];
      const def = cached.storages.find((s) => s.isDefault);
      if (def && !def.readOnly) {
        const key = `${def.id}::${def.defaultDir}`;
        const name = getStorageDisplayName(def, curLoc);
        seen.add(key);
        list.push({
          label: `● ${name} (${t(curLoc, 'cs.defaultTag')})`,
          sub: def.defaultDir || '/',
          target: {
            storageId: def.id,
            storageName: name,
            storageKind: def.kind,
            storageBrand: def.brand,
            dir: def.defaultDir,
          },
        });
      }
      for (const fav of cached.favorites) {
        const st = cached.storages.find((s) => s.id === fav.storageId);
        if (!st || st.readOnly) continue;
        const key = `${st.id}::${fav.dir}`;
        if (seen.has(key)) continue;
        const name = getStorageDisplayName(st, curLoc);
        seen.add(key);
        list.push({
          label: `★ ${fav.label}`,
          sub: `${name} · ${fav.dir}`,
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
      for (const st of cached.storages) {
        if (st.readOnly) continue;
        const key = `${st.id}::${st.defaultDir}`;
        if (seen.has(key)) continue;
        const name = getStorageDisplayName(st, curLoc);
        seen.add(key);
        list.push({
          label: name,
          sub: st.defaultDir || '/',
          target: {
            storageId: st.id,
            storageName: name,
            storageKind: st.kind,
            storageBrand: st.brand,
            dir: st.defaultDir,
          },
        });
      }
      return list;
    }

    async function saveCandidate(
      candidate: MediaCandidate,
      target: SaveTarget,
      entryPoint: 'hover' | 'drag' | 'quick_modal',
    ) {
      const curLoc = loc();
      showToast(t(curLoc, 'cs.savingTo', { storage: target.storageName }));
      const res = await chrome.runtime.sendMessage({
        type: 'SAVU_SAVE_MEDIA',
        payload: {
          candidate,
          target,
          entryPoint,
          pageUrl: location.href,
          pageTitle: document.title,
        },
      });
      if (res?.ok) {
        await refreshState();
        showToast(
          t(curLoc, 'cs.savedToast', {
            file: res.record.actualFilename,
            storage: target.storageName,
          }),
        );
      } else if (res?.record?.status === 'cancelled') {
        await refreshState();
        showToast(t(curLoc, 'rt.taskCancelled'));
      } else {
        showToast(
          t(curLoc, 'cs.saveFailToast', {
            error: res?.record?.errorMessage || res?.error || t(curLoc, 'common.unknownError'),
          }),
        );
      }
    }

    function hideHover() {
      hoverEl.classList.remove('visible', 'expanded');
      menuEl.classList.remove('visible');
      activeMediaEl = null;
    }

    function positionHover(el: HTMLElement) {
      const rect = el.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40 || rect.bottom < 0 || rect.top > window.innerHeight) {
        hideHover();
        return;
      }
      const pad = el instanceof HTMLVideoElement ? 12 : 8;
      const top = Math.max(8, rect.top + pad);
      const left = Math.max(8, Math.min(window.innerWidth - 96, rect.left + pad));
      hoverEl.style.top = `${top}px`;
      hoverEl.style.left = `${left}px`;
    }

    async function getSniffedForSelf(): Promise<MediaCandidate[]> {
      if (Date.now() - cachedSniffed.ts < 1500) {
        return cachedSniffed.items;
      }
      try {
        const res = await chrome.runtime.sendMessage({
          type: 'SAVU_GET_SNIFFED_MEDIA_FOR_SELF',
          payload: { pageTitle: document.title },
        });
        if (res?.ok && Array.isArray(res.items)) {
          cachedSniffed = { ts: Date.now(), items: res.items };
          return res.items;
        }
      } catch {
        // ignore
      }
      return cachedSniffed.items;
    }

    let closeDragDockRef: (force?: boolean) => void = () => {};

    const ctx: ContentCtx = {
      sig,
      hostEl,
      hoverEl,
      menuEl,
      dragDockEl,
      modalMaskEl,
      toastEl,
      shotOverlayEl,
      floatShotEl,
      getCached: () => cached,
      refreshState,
      loc,
      getDefaultTarget,
      getAllWritableTargets,
      getSavedRecordsForUrl,
      saveCandidate,
      showToast,
      hideHover,
      closeDragDock: (force) => closeDragDockRef(force),
      getSniffedForSelf,
      getBypassNextInputClick: () => bypassNextInputClick,
      setBypassNextInputClick: (el) => {
        bypassNextInputClick = el;
      },
    };

    const dragPortal = createDragPortalController(ctx, { shadow, isDisabledOnCurrentPage });
    closeDragDockRef = dragPortal.closeDragDock;

    const screenshotCtrl = createScreenshotController(ctx, {
      uploadChipEl,
      syncFloatingShotWidget,
    });

    function openDisableMenu(anchor: DOMRect) {
      const curLoc = loc();
      menuEl.innerHTML = '';
      const options: Array<{ label: string; onClick: () => Promise<void> }> = [
        {
          label: t(curLoc, 'cs.disablePage'),
          onClick: async () => {
            await chrome.runtime.sendMessage({
              type: 'SAVU_DISABLE_PAGE',
              payload: { pageKey: currentPageKey(), disabled: true },
            });
            await refreshState();
            hideHover();
            showToast(t(curLoc, 'cs.disablePageToast'), async () => {
              await chrome.runtime.sendMessage({
                type: 'SAVU_DISABLE_PAGE',
                payload: { pageKey: currentPageKey(), disabled: false },
              });
              await refreshState();
            });
          },
        },
        {
          label: t(curLoc, 'cs.disableDomain'),
          onClick: async () => {
            const host = location.hostname;
            await chrome.runtime.sendMessage({
              type: 'SAVU_TOGGLE_BLACKLIST',
              payload: { host, blocked: true },
            });
            await refreshState();
            hideHover();
            showToast(t(curLoc, 'cs.disableDomainToast', { host }), async () => {
              await chrome.runtime.sendMessage({
                type: 'SAVU_TOGGLE_BLACKLIST',
                payload: { host, blocked: false },
              });
              await refreshState();
            });
          },
        },
        {
          label: t(curLoc, 'cs.disableGlobal'),
          onClick: async () => {
            await chrome.runtime.sendMessage({
              type: 'SAVU_UPDATE_SETTINGS',
              payload: { hoverEnabled: false },
            });
            await refreshState();
            hideHover();
            showToast(t(curLoc, 'cs.disableGlobalToast'));
          },
        },
      ];

      for (const opt of options) {
        const btn = document.createElement('button');
        btn.className = 'savu-menu-item';
        const left = document.createElement('span');
        left.innerHTML = `<strong>${opt.label}</strong>`;
        btn.appendChild(left);
        btn.onclick = (e) => {
          e.stopPropagation();
          menuEl.classList.remove('visible');
          opt.onClick();
        };
        menuEl.appendChild(btn);
      }

      menuEl.style.left = `${Math.max(8, Math.min(anchor.left, window.innerWidth - 200))}px`;
      menuEl.style.top = `${Math.min(anchor.bottom + 6, window.innerHeight - 140)}px`;
      menuEl.classList.add('visible');
    }

    function openSaveAsMenu(candidate: MediaCandidate, anchor: DOMRect) {
      const curLoc = loc();
      const targets = getAllWritableTargets();
      const savedRecs = getSavedRecordsForUrl(candidate.url);
      menuEl.innerHTML = '';

      const head = document.createElement('div');
      head.className = 'savu-menu-head';
      head.textContent = t(curLoc, 'cs.saveAsHeader');
      menuEl.appendChild(head);

      const SVG_STAR =
        '<svg width="11" height="11" viewBox="0 0 24 24" fill="#176249" stroke="#176249" stroke-width="2" style="flex:none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
      const SVG_DOWNLOAD =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4d5e56" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

      for (const item of targets) {
        const hit = savedRecs.some((r) => r.target.storageId === item.target.storageId);
        const isDefaultItem = item.label.startsWith('●');
        const isFavItem = Boolean(item.target.favoriteLabel);
        const cleanTitle = item.label
          .replace(/^●\s*/, '')
          .replace(/^★\s*/, '')
          .replace(/\s*\((默认|Default)\)\s*$/i, '');

        const btn = document.createElement('button');
        btn.className = 'savu-menu-item';
        btn.innerHTML = `${renderBrandBadgeHtml(item.target.storageBrand || 'local')}<span class="savu-menu-item-body"><span class="savu-menu-item-title">${isFavItem ? SVG_STAR : ''}<span></span></span><small></small></span>`;
        const titleText = btn.querySelector('.savu-menu-item-title span');
        const subText = btn.querySelector('small');
        if (titleText) titleText.textContent = cleanTitle;
        if (subText) subText.textContent = item.sub;

        if (hit) {
          const pill = document.createElement('span');
          pill.className = 'savu-saved-pill';
          pill.textContent = t(curLoc, 'cs.savedPill');
          btn.appendChild(pill);
        } else if (isDefaultItem) {
          const defPill = document.createElement('span');
          defPill.className = 'savu-menu-badge';
          defPill.textContent = t(curLoc, 'storage.defaultBadge');
          btn.appendChild(defPill);
        }

        btn.onclick = (e) => {
          e.stopPropagation();
          menuEl.classList.remove('visible');
          saveCandidate(candidate, item.target, 'hover');
        };
        menuEl.appendChild(btn);
      }

      const sep = document.createElement('div');
      sep.className = 'savu-menu-sep';
      menuEl.appendChild(sep);

      const customBtn = document.createElement('button');
      customBtn.className = 'savu-menu-item action-item';
      customBtn.innerHTML = `<span class="savu-st-badge" style="background:#e3eee8;border:1px solid #c3ddd0;">${SVG_FOLDER_OPEN}</span><span class="savu-menu-item-body"><span class="savu-menu-item-title"><span></span></span><small></small></span>`;
      const customTitle = customBtn.querySelector('.savu-menu-item-title span');
      const customSub = customBtn.querySelector('small');
      if (customTitle) customTitle.textContent = t(curLoc, 'cs.dockCustomDir');
      if (customSub) customSub.textContent = t(curLoc, 'cs.customDirSub');
      customBtn.onclick = (e) => {
        e.stopPropagation();
        menuEl.classList.remove('visible');
        openCustomFolderSaveModal(ctx, candidate, 'hover');
      };
      menuEl.appendChild(customBtn);

      const sysBtn = document.createElement('button');
      sysBtn.className = 'savu-menu-item action-item';
      sysBtn.innerHTML = `<span class="savu-st-badge" style="background:#f1f5f3;border:1px solid #d5e2db;">${SVG_DOWNLOAD}</span><span class="savu-menu-item-body"><span class="savu-menu-item-title"><span></span></span><small></small></span>`;
      const sysTitle = sysBtn.querySelector('.savu-menu-item-title span');
      const sysSub = sysBtn.querySelector('small');
      if (sysTitle) {
        sysTitle.textContent = t(curLoc, 'cs.systemSaveAs').replace(/^[^\p{L}\p{N}]+/u, '');
      }
      if (sysSub) sysSub.textContent = t(curLoc, 'cs.systemSaveAsSub');
      sysBtn.onclick = (e) => {
        e.stopPropagation();
        menuEl.classList.remove('visible');
        saveCandidate(
          candidate,
          {
            storageId: 'local-downloads',
            storageName: t(curLoc, 'common.localComputer'),
            storageKind: 'local',
            storageBrand: 'local',
            dir: '',
            saveAsDialog: true,
          },
          'hover',
        );
      };
      menuEl.appendChild(sysBtn);

      menuEl.classList.add('visible');
      const mw = menuEl.offsetWidth || 276;
      const mh = menuEl.offsetHeight || 300;
      const left = Math.max(8, Math.min(anchor.left, window.innerWidth - mw - 12));
      const top =
        anchor.bottom + 6 + mh <= window.innerHeight - 10
          ? anchor.bottom + 6
          : Math.max(8, anchor.top - mh - 6);
      menuEl.style.left = `${left}px`;
      menuEl.style.top = `${top}px`;
    }

    function renderHoverPill(
      candidate: MediaCandidate,
      hoveredVideoEl?: HTMLVideoElement,
      initialResolution?: HoverVideoResolution,
    ) {
      const curLoc = loc();
      const def = getDefaultTarget();
      const savedRecs = getSavedRecordsForUrl(candidate.url);

      hoverEl.innerHTML = '';

      // Corner X is always visible as soon as the hover pill appears (zero shift on expand)
      const closeX = document.createElement('button');
      closeX.className = 'savu-corner-x';
      closeX.title = t(curLoc, 'cs.disableOptions');
      closeX.textContent = '×';
      closeX.onclick = (e) => {
        e.stopPropagation();
        openDisableMenu(closeX.getBoundingClientRect());
      };

      const pill = document.createElement('div');
      pill.className = 'savu-pill';

      const btnSave = document.createElement('button');
      btnSave.className = 'savu-pill-save';
      btnSave.title = def
        ? t(curLoc, 'cs.saveToTooltip', { storage: def.storageName })
        : t(curLoc, 'cs.saveLabel');
      btnSave.innerHTML = `<span class="savu-s-wrap"><span class="savu-s-dot" style="background:none;overflow:hidden;border-radius:5px;">${SAVU_MARK_SVG}</span>${savedRecs.length ? '<span class="savu-saved-dot">✓</span>' : ''}</span><span class="savu-save-label">${t(curLoc, 'cs.saveLabel')}</span>`;
      btnSave.onclick = async (e) => {
        e.stopPropagation();
        const tTarget = getDefaultTarget();
        if (!tTarget) return;

        if (candidate.kind === 'video') {
          let resolved = initialResolution;
          if (hoveredVideoEl) {
            cachedSniffed.ts = 0; // force fresh recency-ranked stream lookup on click
            const freshSniffed = await getSniffedForSelf();
            resolved =
              resolveHoverVideoCandidates(hoveredVideoEl, freshSniffed, cached?.settings) ??
              resolved;
          }
          const alwaysConfirm = Boolean(cached?.settings.videoConfirmBeforeSave);
          if (resolved && (alwaysConfirm || resolved.ambiguous)) {
            openVideoConfirmModal(ctx, resolved.candidates, tTarget, resolved.ambiguous, hoveredVideoEl);
            return;
          }
          if (resolved) {
            saveCandidate(resolved.primary, tTarget, 'hover');
            return;
          }
        }
        saveCandidate(candidate, tTarget, 'hover');
      };

      const sep = document.createElement('span');
      sep.className = 'savu-pill-sep';

      const btnAs = document.createElement('button');
      btnAs.className = 'savu-pill-as';
      btnAs.title = t(curLoc, 'cs.saveAsTooltip');
      btnAs.innerHTML = `<svg class="savu-svg" viewBox="0 0 24 24"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><path d="M12 10v6"/><path d="m9 13 3 3 3-3"/></svg>`;
      btnAs.onclick = async (e) => {
        e.stopPropagation();
        if (candidate.kind === 'video') {
          let resolved = initialResolution;
          if (hoveredVideoEl) {
            cachedSniffed.ts = 0;
            const freshSniffed = await getSniffedForSelf();
            resolved =
              resolveHoverVideoCandidates(hoveredVideoEl, freshSniffed, cached?.settings) ??
              resolved;
          }
          const alwaysConfirm = Boolean(cached?.settings.videoConfirmBeforeSave);
          if (resolved && (alwaysConfirm || resolved.ambiguous)) {
            openVideoConfirmModal(
              ctx,
              resolved.candidates,
              getDefaultTarget(),
              resolved.ambiguous,
              hoveredVideoEl,
            );
            return;
          }
        }
        openSaveAsMenu(candidate, btnAs.getBoundingClientRect());
      };

      pill.append(btnSave, sep, btnAs);
      hoverEl.append(closeX, pill);
    }

    function scheduleHide() {
      if (hoverHideTimer) window.clearTimeout(hoverHideTimer);
      hoverHideTimer = window.setTimeout(() => {
        if (!menuEl.classList.contains('visible')) {
          hideHover();
        }
      }, 180);
    }

    hoverEl.addEventListener('mouseenter', () => {
      if (hoverHideTimer) window.clearTimeout(hoverHideTimer);
      hoverEl.classList.add('expanded');
    });
    hoverEl.addEventListener('mouseleave', () => scheduleHide());
    document.addEventListener('click', () => menuEl.classList.remove('visible'), { signal: sig });

    // Two-stage hover listener on eligible images, videos, and upload anchors
    document.addEventListener(
      'mouseover',
      async (e) => {
        if (e.target === hostEl || (e.target instanceof Node && hostEl.contains(e.target))) return;
        const composed = typeof e.composedPath === 'function' ? e.composedPath() : [];
        if (composed.includes(hostEl)) return;
        const target = (composed[0] instanceof Element ? composed[0] : null) ?? e.target;
        if (!cached) await refreshState();

        // 1. Check upload visual anchor hover (non-intrusive S floating chip)
        if (cached?.settings.uploadHoverEnabled && !isDisabledOnCurrentPage()) {
          const uploadMatch = findUploadMatchForTarget(target);
          if (uploadMatch) {
            if (uploadHideTimer) window.clearTimeout(uploadHideTimer);
            activeUploadMatch = uploadMatch;
            uploadChipEl.classList.add('visible');
            const anchorRect = uploadMatch.anchor.getBoundingClientRect();
            computePosition(uploadMatch.anchor, uploadChipEl, {
              placement: anchorRect.width > 220 ? 'top-start' : 'top-end',
              strategy: 'fixed',
              middleware: [offset(4), flip(), shift({ padding: 8 })],
            }).then(({ x, y }) => {
              uploadChipEl.style.left = `${x}px`;
              uploadChipEl.style.top = `${y}px`;
            });
          }
        }

        // 2. Check video player hover FIRST so a video's background poster <img> never hijacks video saving
        if (!cached?.settings.hoverEnabled || isDisabledOnCurrentPage()) return;
        if (target instanceof Node && hostEl.contains(target)) return;

        const hoveredVideo = findVideoUnderPoint(e.clientX, e.clientY);
        if (hoveredVideo) {
          if (hoverHideTimer) window.clearTimeout(hoverHideTimer);
          if (activeMediaEl === hoveredVideo && hoverEl.classList.contains('visible')) return;

          if (hoverShowTimer) window.clearTimeout(hoverShowTimer);
          const { clientX, clientY } = e;
          const minW = cached.settings.hoverMinWidth;
          const minH = cached.settings.hoverMinHeight;
          hoverShowTimer = window.setTimeout(async () => {
            let resolved = resolveHoverVideoCandidates(hoveredVideo, [], cached?.settings);
            if (!resolved) {
              const sniffed = await getSniffedForSelf();
              resolved = resolveHoverVideoCandidates(hoveredVideo, sniffed, cached?.settings);
            }
            if (resolved) {
              activeMediaEl = hoveredVideo;
              renderHoverPill(resolved.primary, hoveredVideo, resolved);
              positionHover(hoveredVideo);
              hoverEl.classList.remove('expanded');
              hoverEl.classList.add('visible');
              return;
            }
            const fallbackImg =
              target instanceof HTMLImageElement && isEligibleHoverImage(target, minW, minH)
                ? target
                : findImageUnderPoint(hostEl, clientX, clientY, target, minW, minH);
            if (fallbackImg) {
              const cand = buildImageCandidate(fallbackImg, cached?.settings);
              if (!cand) return;
              activeMediaEl = fallbackImg;
              renderHoverPill(cand);
              positionHover(fallbackImg);
              hoverEl.classList.remove('expanded');
              hoverEl.classList.add('visible');
            }
          }, 140);
          return;
        }

        // 3. Check image hover (supports both direct <img> and card-overlay sites)
        const hoveredImg = findImageUnderPoint(
          hostEl,
          e.clientX,
          e.clientY,
          target,
          cached.settings.hoverMinWidth,
          cached.settings.hoverMinHeight,
        );
        if (hoveredImg) {
          if (hoverHideTimer) window.clearTimeout(hoverHideTimer);
          if (activeMediaEl === hoveredImg && hoverEl.classList.contains('visible')) return;

          if (hoverShowTimer) window.clearTimeout(hoverShowTimer);
          hoverShowTimer = window.setTimeout(() => {
            const cand = buildImageCandidate(hoveredImg, cached?.settings);
            if (!cand) return;
            activeMediaEl = hoveredImg;
            renderHoverPill(cand);
            positionHover(hoveredImg);
            hoverEl.classList.remove('expanded');
            hoverEl.classList.add('visible');
          }, 120);
        }
      },
      { capture: true, signal: sig },
    );

    document.addEventListener(
      'mouseout',
      (e) => {
        if (activeMediaEl instanceof HTMLImageElement || activeMediaEl instanceof HTMLVideoElement) {
          const r = activeMediaEl.getBoundingClientRect();
          const stillInsideMedia =
            e.clientX >= r.left + 2 &&
            e.clientX <= r.right - 2 &&
            e.clientY >= r.top + 2 &&
            e.clientY <= r.bottom - 2;
          if (!stillInsideMedia) {
            if (hoverShowTimer) window.clearTimeout(hoverShowTimer);
            scheduleHide();
          }
        }
        if (activeUploadMatch && e.target instanceof Node && activeUploadMatch.anchor.contains(e.target)) {
          if (uploadHideTimer) window.clearTimeout(uploadHideTimer);
          uploadHideTimer = window.setTimeout(() => {
            uploadChipEl.classList.remove('visible');
          }, 450);
        }
      },
      { capture: true, signal: sig },
    );

    uploadChipEl.addEventListener('mouseenter', () => {
      if (uploadHideTimer) window.clearTimeout(uploadHideTimer);
    });
    uploadChipEl.addEventListener('mouseleave', () => {
      uploadHideTimer = window.setTimeout(() => uploadChipEl.classList.remove('visible'), 300);
    });
    uploadChipEl.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (activeUploadMatch) {
        openInPageNasPicker(ctx, activeUploadMatch, { showLocalFallback: true });
      }
    });

    const UPLOAD_PROMPT_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
    const UPLOAD_PROMPT_MAX_IGNORES = 2;
    const UPLOAD_PROMPT_AUTO_HIDE_MS = 10_000;

    function hideUploadPrompt() {
      if (uploadPromptHideTimer) {
        window.clearTimeout(uploadPromptHideTimer);
        uploadPromptHideTimer = null;
      }
      uploadPromptEl.classList.remove('visible');
    }

    function scheduleUploadPromptAutoHide() {
      if (uploadPromptHideTimer) window.clearTimeout(uploadPromptHideTimer);
      if (uploadPromptHovering || !uploadPromptEl.classList.contains('visible')) return;
      // Wait for browser window to regain focus (e.g. after native OS file dialog closes)
      if (!document.hasFocus()) return;
      uploadPromptHideTimer = window.setTimeout(() => {
        hideUploadPrompt();
      }, UPLOAD_PROMPT_AUTO_HIDE_MS);
    }

    uploadPromptEl.addEventListener('mouseenter', () => {
      uploadPromptHovering = true;
      if (uploadPromptHideTimer) {
        window.clearTimeout(uploadPromptHideTimer);
        uploadPromptHideTimer = null;
      }
    });
    uploadPromptEl.addEventListener('mouseleave', () => {
      uploadPromptHovering = false;
      scheduleUploadPromptAutoHide();
    });
    window.addEventListener(
      'focus',
      () => {
        if (uploadPromptEl.classList.contains('visible')) {
          scheduleUploadPromptAutoHide();
        }
      },
      { signal: sig },
    );

    async function maybeShowUploadInterceptPrompt() {
      if (uploadPromptShownThisSession) return;
      if (!cached) await refreshState();
      if (!cached || isDisabledOnCurrentPage() || isUploadInterceptEnabledOnCurrentPage()) return;
      // Only prompt users who actually connected at least one NAS or Cloud Drive
      if (!cached.storages.some((s) => isRemoteStorageProfile(s))) return;

      const host = location.hostname.toLowerCase();
      if (!host) return;
      const dismissed = cached.settings.uploadPromptDismissedHosts ?? [];
      if (dismissed.includes(host)) return;

      const stats = cached.settings.uploadPromptStats ?? {};
      const stat = stats[host];
      if (stat && (stat.count >= UPLOAD_PROMPT_MAX_IGNORES || Date.now() - stat.lastShownAt < UPLOAD_PROMPT_COOLDOWN_MS)) {
        return;
      }

      uploadPromptShownThisSession = true;
      const nextStats = {
        ...stats,
        [host]: { count: (stat?.count ?? 0) + 1, lastShownAt: Date.now() },
      };
      chrome.runtime
        .sendMessage({
          type: 'SAVU_UPDATE_SETTINGS',
          payload: { uploadPromptStats: nextStats },
        })
        .catch(() => {});

      const curLoc = loc();
      uploadPromptEl.innerHTML = '';

      const head = document.createElement('div');
      head.className = 'savu-upload-prompt-head';
      const titleWrap = document.createElement('span');
      titleWrap.className = 'savu-upload-prompt-title';
      titleWrap.innerHTML = `<span class="savu-s-dot" style="background:none;overflow:hidden;border-radius:5px;">${SAVU_MARK_SVG}</span><span></span>`;
      const titleSpan = titleWrap.querySelector('span:last-child');
      if (titleSpan) titleSpan.textContent = t(curLoc, 'cs.uploadPromptTitle');

      const dismissHostPermanently = async () => {
        hideUploadPrompt();
        const latestDismissed = Array.from(
          new Set([...(cached?.settings.uploadPromptDismissedHosts ?? []), host]),
        );
        await chrome.runtime
          .sendMessage({
            type: 'SAVU_UPDATE_SETTINGS',
            payload: { uploadPromptDismissedHosts: latestDismissed },
          })
          .catch(() => {});
        await refreshState();
      };

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'savu-upload-prompt-close';
      closeBtn.textContent = '×';
      closeBtn.title = t(curLoc, 'cs.uploadPromptDismiss');
      closeBtn.onclick = (ev) => {
        ev.stopPropagation();
        void dismissHostPermanently();
      };
      head.append(titleWrap, closeBtn);

      const desc = document.createElement('div');
      desc.className = 'savu-upload-prompt-desc';
      desc.textContent = t(curLoc, 'cs.uploadPromptDesc');

      const actions = document.createElement('div');
      actions.className = 'savu-upload-prompt-actions';

      const btnHost = document.createElement('button');
      btnHost.type = 'button';
      btnHost.className = 'savu-btn primary';
      btnHost.textContent = t(curLoc, 'cs.uploadPromptHost');
      btnHost.onclick = async (ev) => {
        ev.stopPropagation();
        hideUploadPrompt();
        await chrome.runtime
          .sendMessage({
            type: 'SAVU_TOGGLE_UPLOAD_INTERCEPT_HOST',
            payload: { host, enabled: true },
          })
          .catch(() => {});
        await refreshState();
        showToast(t(curLoc, 'cs.uploadPromptEnabledHost', { host }));
      };

      const btnPage = document.createElement('button');
      btnPage.type = 'button';
      btnPage.className = 'savu-btn';
      btnPage.textContent = t(curLoc, 'cs.uploadPromptPage');
      btnPage.onclick = async (ev) => {
        ev.stopPropagation();
        hideUploadPrompt();
        await chrome.runtime
          .sendMessage({
            type: 'SAVU_TOGGLE_UPLOAD_INTERCEPT_PAGE',
            payload: { pageKey: currentPageKey(), enabled: true },
          })
          .catch(() => {});
        await refreshState();
        showToast(t(curLoc, 'cs.uploadPromptEnabledPage'));
      };

      const btnDismiss = document.createElement('button');
      btnDismiss.type = 'button';
      btnDismiss.className = 'savu-upload-prompt-dismiss';
      btnDismiss.textContent = t(curLoc, 'cs.uploadPromptDismiss');
      btnDismiss.onclick = (ev) => {
        ev.stopPropagation();
        void dismissHostPermanently();
      };

      actions.append(btnHost, btnPage, btnDismiss);
      uploadPromptEl.append(head, desc, actions);
      uploadPromptEl.classList.add('visible');
      scheduleUploadPromptAutoHide();
    }

    // Opt-in file input click interception + passive non-blocking prompt for unrecognized uploads
    window.addEventListener(
      'click',
      (e) => {
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
        const firstTarget = path[0] ?? e.target;
        let fileInput: HTMLInputElement | null = null;
        if (
          firstTarget instanceof HTMLInputElement &&
          firstTarget.type === 'file' &&
          !firstTarget.disabled
        ) {
          fileInput = firstTarget;
        } else if (firstTarget instanceof Element) {
          const label = firstTarget.closest('label');
          const ctrl = label?.control;
          if (ctrl instanceof HTMLInputElement && ctrl.type === 'file' && !ctrl.disabled) {
            fileInput = ctrl;
          }
        }
        if (!fileInput) return;

        if (!isUploadInterceptEnabledOnCurrentPage()) {
          // Never hijack or block native file chooser — passively offer a one-time opt-in card
          // only when this upload control wasn't recognized by the static hover chip.
          if (!resolveUploadVisualAnchor(fileInput)) {
            void maybeShowUploadInterceptPrompt();
          }
          return;
        }

        if (fileInput.getAttribute('data-savu-bypass-once') === '1') {
          fileInput.removeAttribute('data-savu-bypass-once');
          return;
        }
        if (bypassNextInputClick === fileInput) {
          bypassNextInputClick = null;
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const match: UploadAnchorMatch = {
          input: fileInput,
          anchor: resolveUploadVisualAnchor(fileInput) || fileInput,
        };
        activeUploadMatch = match;
        openInPageNasPicker(ctx, match, { showLocalFallback: true });
      },
      { capture: true, signal: sig },
    );

    // Companion listener for programmatic input.click() / input.showPicker() intercepted by MAIN-world hook
    window.addEventListener(
      'savu-intercepted-file-input',
      (ev) => {
        if (!isUploadInterceptEnabledOnCurrentPage()) return;
        const token = (ev as CustomEvent<{ token?: string }>).detail?.token;
        if (!token) return;
        const input = document.querySelector<HTMLInputElement>(
          `input[data-savu-upload-token="${CSS.escape(token)}"]`,
        );
        if (input && !input.disabled) {
          const match: UploadAnchorMatch = {
            input,
            anchor: resolveUploadVisualAnchor(input) || input,
          };
          activeUploadMatch = match;
          openInPageNasPicker(ctx, match, { showLocalFallback: true, interceptToken: token });
        } else {
          openInPageNasPicker(ctx, null, { showLocalFallback: true, interceptToken: token });
        }
      },
      { signal: sig },
    );

    // Companion listener for window.showOpenFilePicker() (File System Access API) intercepted by MAIN-world hook
    window.addEventListener(
      'savu-intercepted-fsa-picker',
      (ev) => {
        if (!isUploadInterceptEnabledOnCurrentPage()) return;
        const reqId = (ev as CustomEvent<{ reqId?: string }>).detail?.reqId;
        if (!reqId) return;
        openInPageNasPicker(ctx, null, { showLocalFallback: true, fsaReqId: reqId });
      },
      { signal: sig },
    );

    window.addEventListener(
      'scroll',
      () => {
        if (activeMediaEl && hoverEl.classList.contains('visible')) {
          positionHover(activeMediaEl);
        }
      },
      { passive: true, signal: sig },
    );

    async function runLoadMore() {
      if (loadMoreRunning) return { ok: true };
      loadMoreRunning = true;
      const startedAt = Date.now();
      let noNewRounds = 0;
      let prevCount = document.querySelectorAll('img, video, audio').length;

      const stopOnUser = () => {
        loadMoreRunning = false;
      };
      const stopOnKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') loadMoreRunning = false;
      };
      window.addEventListener('wheel', stopOnUser, { passive: true, once: true });
      window.addEventListener('keydown', stopOnKey);

      try {
        while (loadMoreRunning) {
          if (Date.now() - startedAt > 30_000) break;
          if (prevCount >= 500) break;
          window.scrollBy({ top: Math.round(window.innerHeight * 0.85), behavior: 'smooth' });
          await new Promise((r) => setTimeout(r, 800));
          const nowCount = document.querySelectorAll('img, video, audio').length;
          if (nowCount > prevCount) {
            prevCount = nowCount;
            noNewRounds = 0;
          } else {
            noNewRounds++;
            if (noNewRounds >= 3) break;
          }
          const atBottom =
            window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
          if (atBottom && noNewRounds >= 2) break;
        }
      } finally {
        loadMoreRunning = false;
        window.removeEventListener('wheel', stopOnUser);
        window.removeEventListener('keydown', stopOnKey);
      }
      return { ok: true, count: prevCount };
    }

    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === 'SAVU_HIDE_OVERLAYS_FOR_CAPTURE') {
        screenshotCtrl.hideAllSavuOverlaysForCapture();
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_RESTORE_OVERLAYS_AFTER_CAPTURE') {
        syncFloatingShotWidget();
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_START_REGION_CAPTURE' && msg.payload?.dataUrl) {
        screenshotCtrl.startRegionCapture(String(msg.payload.dataUrl));
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_FULLPAGE_PREPARE') {
        sendResponse({ ok: true, ...screenshotCtrl.prepareFullPage() });
        return false;
      }
      if (msg?.type === 'SAVU_FULLPAGE_SCROLL') {
        const y = Number(msg.payload?.y) || 0;
        const actualY = screenshotCtrl.scrollFullPageTile(y, msg.payload?.isFirst !== false);
        sendResponse({ ok: true, actualY });
        return false;
      }
      if (msg?.type === 'SAVU_FULLPAGE_RESTORE') {
        screenshotCtrl.restoreFullPageState();
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_PING') {
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_SCAN_PAGE') {
        const minW = cached?.settings.hoverMinWidth ?? 120;
        const minH = cached?.settings.hoverMinHeight ?? 120;
        const items = scanPageMedia({
          minWidth: minW,
          minHeight: minH,
          includeSmall: Boolean(msg.payload?.includeSmall),
          namingSettings: cached?.settings,
        });
        const pagePoster = getPageVideoPosterUrl(document);
        const pageContext = extractPageContext(document, location.href);
        const domMediaUrls = items.filter((i) => i.kind !== 'image').map((i) => normalizeMediaUrl(i.url));
        chrome.runtime
          .sendMessage({
            type: 'SAVU_REPORT_TAB_MEDIA_COUNT',
            payload: { domCount: items.length, domMediaUrls },
          })
          .catch(() => {});
        sendResponse({
          ok: true,
          items,
          pagePoster,
          pageContext,
          pageUrl: location.href,
          pageTitle: document.title,
        });
        return false;
      }
      if (msg?.type === 'SAVU_OPEN_QUICK_COLLECT') {
        openInPageQuickCollectModal(ctx);
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_CAPTURE_HTML_SNAPSHOT') {
        const snap = captureStandaloneHtmlSnapshot(document, location.href);
        sendResponse({ ok: true, ...snap });
        return false;
      }
      if (msg?.type === 'SAVU_LOAD_MORE_START') {
        runLoadMore().then(sendResponse);
        return true;
      }
      if (msg?.type === 'SAVU_LOAD_MORE_STOP') {
        loadMoreRunning = false;
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_PROGRESS_UPDATE' && msg.payload) {
        const p = msg.payload as {
          recordId?: string;
          filename?: string;
          stage?: string;
          stageLabel?: string;
          percent?: number;
        };
        if (p.stage === 'downloading' || p.stage === 'muxing' || p.stage === 'uploading') {
          const curLoc = loc();
          const rid = p.recordId;
          showToast(
            `${p.stageLabel || t(curLoc, 'rt.processing')} (${p.percent ?? 0}%)`,
            rid
              ? () => {
                  showToast(t(curLoc, 'transfer.cancelling'));
                  chrome.runtime
                    .sendMessage({ type: 'SAVU_CANCEL_TASK', payload: { recordId: rid } })
                    .catch(() => {});
                }
              : undefined,
            t(curLoc, 'transfer.cancelBtn'),
            rid ? `progress:${rid}` : undefined,
          );
        } else if (p.stage === 'cancelled') {
          showToast(t(loc(), 'rt.taskCancelled'));
        }
        return false;
      }
      if (msg?.type === 'SAVU_NOTIFY_TOAST' && msg.payload?.message) {
        showToast(String(msg.payload.message));
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_SIDEBAR_DRAG_START' && msg.payload) {
        dragPortal.setActiveSidebarDrag(msg.payload);
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_SIDEBAR_DRAG_END') {
        dragPortal.clearSidebarDragOverlay();
        sendResponse({ ok: true });
        return false;
      }
      if (msg?.type === 'SAVU_DELIVER_FILES_TO_PAGE') {
        const targetInput =
          activeUploadMatch?.input && document.contains(activeUploadMatch.input)
            ? activeUploadMatch.input
            : document.querySelector<HTMLInputElement>('input[type="file"]:not([disabled])');
        if (!targetInput) {
          sendResponse({ ok: false, error: t(loc(), 'rt.noUploadInput') });
          return false;
        }
        const res = deliverFilesToInput(
          targetInput,
          msg.payload?.files ?? [],
          activeUploadMatch?.anchor,
        );
        if (res.ok) showToast(t(loc(), 'rt.deliveredCount', { count: res.count }));
        sendResponse(res);
        return false;
      }
      return false;
    });

    chrome.storage.onChanged.addListener(() => {
      refreshState().then(() => {
        if (isDisabledOnCurrentPage()) hideHover();
      });
    });

    // Report detected media count to background so extension toolbar icon shows live per-tab badge
    let reportCountTimer: number | null = null;
    function scheduleReportMediaCount(delayMs = 700) {
      if (reportCountTimer) window.clearTimeout(reportCountTimer);
      reportCountTimer = window.setTimeout(() => {
        if (!chrome.runtime?.id) return;
        const minW = cached?.settings.hoverMinWidth ?? 120;
        const minH = cached?.settings.hoverMinHeight ?? 120;
        const items = scanPageMedia({ minWidth: minW, minHeight: minH, includeSmall: false });
        const domMediaUrls = items.filter((i) => i.kind !== 'image').map((i) => normalizeMediaUrl(i.url));
        try {
          chrome.runtime
            .sendMessage({
              type: 'SAVU_REPORT_TAB_MEDIA_COUNT',
              payload: { domCount: items.length, domMediaUrls },
            })
            .catch(() => {});
        } catch {
          // Extension context invalidated after reload
        }
      }, delayMs);
    }

    const mediaObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.addedNodes.length > 0) {
          scheduleReportMediaCount(1000);
          return;
        }
      }
    });
    if (document.body) {
      mediaObserver.observe(document.body, { childList: true, subtree: true });
    }
    sig.addEventListener('abort', () => {
      mediaObserver.disconnect();
      if (reportCountTimer) window.clearTimeout(reportCountTimer);
    });

    refreshState().then(() => scheduleReportMediaCount(500));
  },
});
