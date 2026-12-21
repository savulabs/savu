import { isEligibleHoverImage } from '../lib/media/media-detector';

export const SAVU_MARK_SVG = `<svg viewBox="0 0 128 128" width="100%" height="100%" aria-hidden="true"><rect width="128" height="128" rx="30" fill="#0f382a"/><rect x="26" y="22" width="60" height="46" rx="12" fill="#34d399" fill-opacity="0.34" stroke="#6ee7b7" stroke-width="5"/><circle cx="43" cy="38" r="5" fill="#a7f3d0"/><rect x="38" y="52" width="64" height="52" rx="14" fill="#ffffff"/><path d="M70 65 V89 M59 79 L70 90 L81 79" fill="none" stroke="#176249" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const MORE_DOTS_SVG = `<svg class="savu-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/></svg>`;

export const SVG_FOLDER =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#176249" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>';
export const SVG_FOLDER_OPEN =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#176249" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/></svg>';
export const SVG_FOLDER_PLUS =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10v6"/><path d="M9 13h6"/><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>';
export const SVG_CHEVRON_R =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
export const SVG_CHEVRON_D =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
export const SVG_SEARCH =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
export const SVG_REFRESH =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>';
export const SVG_CHECK =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

export function isOpaqueBlockingOverlay(el: Element, imgRect: DOMRect): boolean {
  const tag = el.tagName;
  if (tag === 'HEADER' || tag === 'NAV' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  const role = el.getAttribute('role');
  if (role === 'dialog' || role === 'alertdialog' || role === 'menu' || role === 'navigation') {
    return true;
  }
  const style = window.getComputedStyle(el);
  const bg = style.backgroundColor;
  if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
    const alphaMatch = bg.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)/);
    const isFullyOpaque = !alphaMatch || parseFloat(alphaMatch[1]) >= 0.96;
    if (isFullyOpaque) {
      const r = el.getBoundingClientRect();
      // Allow small opaque action badges/buttons on top of a card, but block large opaque covers/modals
      if (r.width >= imgRect.width * 0.65 && r.height >= imgRect.height * 0.65) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Resolves an eligible <img> under the cursor even when design-gallery cards (Dribbble, Behance,
 * Wallhaven, Pinterest, Unsplash, Instagram, etc.) place a transparent <a>/<div> overlay on top
 * of the <img> or set `pointer-events: none` on the <img>.
 */
export function findImageUnderPoint(
  hostEl: HTMLElement,
  clientX: number,
  clientY: number,
  target: EventTarget | null,
  minW: number,
  minH: number,
): HTMLImageElement | null {
  // 1. Direct <img> fast path (never steal focus from a <video>)
  if (target instanceof HTMLVideoElement) {
    return null;
  }
  if (target instanceof HTMLImageElement) {
    return isEligibleHoverImage(target, minW, minH) ? target : null;
  }
  if (!(target instanceof Element) || hostEl.contains(target)) {
    return null;
  }
  if (target.closest('header, nav, [role="dialog"], [role="menu"], input, textarea, select')) {
    return null;
  }

  // 2. Native hit-test stack (handles transparent <a>/<div> overlays directly above <img>)
  if (typeof document.elementsFromPoint === 'function') {
    const stack = document.elementsFromPoint(clientX, clientY);
    const aboveEls: Element[] = [];
    const limit = Math.min(stack.length, 8);
    for (let i = 0; i < limit; i++) {
      const el = stack[i];
      if (hostEl.contains(el)) continue;
      // Never penetrate through a <video> player to grab a background poster <img> behind it
      if (el instanceof HTMLVideoElement) {
        return null;
      }
      if (el instanceof HTMLImageElement) {
        if (!isEligibleHoverImage(el, minW, minH)) continue;
        const imgRect = el.getBoundingClientRect();
        const blocked = aboveEls.some((above) => isOpaqueBlockingOverlay(above, imgRect));
        if (!blocked) return el;
        return null;
      }
      aboveEls.push(el);
    }
  }

  // 3. Ancestor card lookup (handles <img> with `pointer-events: none` skipped by elementsFromPoint)
  let container: Element | null = target;
  for (let depth = 0; depth < 4 && container; depth++) {
    if (container === document.body || container === document.documentElement) break;
    const cRect = container.getBoundingClientRect();
    // Only inspect card-sized containers, never full-page wrappers
    if (cRect.width > window.innerWidth * 0.92 && cRect.height > window.innerHeight * 0.92) {
      break;
    }
    // If this card container holds a visible <video> under the cursor, yield to video hover
    const videosInCard = container.querySelectorAll<HTMLVideoElement>('video');
    for (const v of videosInCard) {
      const vr = v.getBoundingClientRect();
      if (
        vr.width >= 160 &&
        vr.height >= 100 &&
        clientX >= vr.left &&
        clientX <= vr.right &&
        clientY >= vr.top &&
        clientY <= vr.bottom
      ) {
        return null;
      }
    }
    const imgs = container.querySelectorAll<HTMLImageElement>('img');
    if (imgs.length > 0 && imgs.length <= 6) {
      for (const img of imgs) {
        if (!isEligibleHoverImage(img, minW, minH)) continue;
        const r = img.getBoundingClientRect();
        if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
          return img;
        }
      }
    }
    container = container.parentElement;
  }

  return null;
}

export function findVideoUnderPoint(clientX: number, clientY: number): HTMLVideoElement | null {
  const videos = document.querySelectorAll<HTMLVideoElement>('video');
  let best: HTMLVideoElement | null = null;
  let bestArea = 0;
  for (const v of videos) {
    const r = v.getBoundingClientRect();
    if (r.width < 160 || r.height < 100) continue;
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      const st = window.getComputedStyle(v);
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') <= 0.05) {
        continue;
      }
      const area = r.width * r.height;
      if (!best || (!v.paused && best.paused) || area > bestArea) {
        best = v;
        bestArea = area;
      }
    }
  }
  return best;
}

// Render a proportionally scaled thumbnail of the actual dragged image so large images
// stay recognizable without blocking the drop zone. Must run synchronously in dragstart.
export function applyScaledDragImage(e: DragEvent, img: HTMLImageElement) {
  const dt = e.dataTransfer;
  if (!dt || typeof dt.setDragImage !== 'function') return;

  const rect = img.getBoundingClientRect();
  const natW = img.naturalWidth || Math.round(rect.width);
  const natH = img.naturalHeight || Math.round(rect.height);
  if (natW <= 0 || natH <= 0) return;

  const MAX_DIM = 88;
  const MIN_DIM = 36;
  const baseW = rect.width > 0 ? rect.width : natW;
  const baseH = rect.height > 0 ? rect.height : natH;
  const scale = Math.min(1, MAX_DIM / Math.max(baseW, baseH));
  const targetW = Math.min(MAX_DIM, Math.max(MIN_DIM, Math.round(baseW * scale)));
  const targetH = Math.min(MAX_DIM, Math.max(MIN_DIM, Math.round(baseH * scale)));

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pad = 4;
  const boxW = targetW + pad * 2;
  const boxH = targetH + pad * 2;
  let wrapper: HTMLDivElement | null = null;

  try {
    wrapper = document.createElement('div');
    wrapper.style.cssText =
      `all:initial!important;display:block!important;position:fixed!important;top:-9999px!important;left:-9999px!important;` +
      `width:${boxW}px!important;height:${boxH}px!important;pointer-events:none!important;`;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(boxW * dpr);
    canvas.height = Math.round(boxH * dpr);
    canvas.style.cssText =
      `all:initial!important;display:block!important;width:${boxW}px!important;height:${boxH}px!important;`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const radius = 9;
    const traceRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    };

    // Soft elevation shadow behind the thumbnail
    ctx.save();
    ctx.shadowColor = 'rgba(15, 28, 22, 0.36)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    traceRoundedRect(pad, pad, targetW, targetH, radius);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    // Draw actual image scaled with object-fit: cover when clamped for extreme aspect ratios
    ctx.save();
    traceRoundedRect(pad, pad, targetW, targetH, radius);
    ctx.clip();
    const imgAspect = natW / natH;
    const boxAspect = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = natW;
    let sh = natH;
    if (imgAspect > boxAspect) {
      sw = natH * boxAspect;
      sx = (natW - sw) / 2;
    } else if (imgAspect < boxAspect) {
      sh = natW / boxAspect;
      sy = (natH - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, pad, pad, targetW, targetH);
    ctx.restore();

    // Crisp subtle frame so the thumbnail stands out cleanly on dark or light pages
    traceRoundedRect(pad + 0.75, pad + 0.75, targetW - 1.5, targetH - 1.5, radius);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    wrapper.appendChild(canvas);
    document.documentElement.appendChild(wrapper);
    dt.setDragImage(wrapper, Math.round(boxW / 2), Math.round(boxH / 2));
    const nodeToRemove = wrapper;
    window.setTimeout(() => nodeToRemove.remove(), 0);
  } catch {
    wrapper?.remove();
  }
}

export function bindDropZoneFeedback(
  el: HTMLElement,
  onToggle?: (over: boolean) => void,
  onDrop?: (ev: DragEvent) => void,
) {
  let enterCount = 0;
  const setOver = (over: boolean) => {
    el.classList.toggle('over', over);
    onToggle?.(over);
  };
  el.addEventListener('dragenter', (ev) => {
    ev.preventDefault();
    enterCount++;
    setOver(true);
  });
  el.addEventListener('dragover', (ev) => {
    ev.preventDefault();
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
    if (!el.classList.contains('over')) setOver(true);
  });
  el.addEventListener('dragleave', () => {
    enterCount = Math.max(0, enterCount - 1);
    if (enterCount === 0) setOver(false);
  });
  el.addEventListener('drop', (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    enterCount = 0;
    setOver(false);
    onDrop?.(ev);
  });
}

export function renderBrandBadgeHtml(brand: string): string {
  if (brand === 'googledrive') {
    return `<span class="savu-st-badge" style="background:#f1f5f9;border:1px solid #dce6e0;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M8.5 3.5h7l6.5 11.3h-7L8.5 3.5Z" fill="#FBBC05"/><path d="M2 14.8 8.5 3.5l3.5 6.1L5.5 21 2 14.8Z" fill="#0F9D58"/><path d="M5.5 21h13l3.5-6.2H9L5.5 21Z" fill="#4285F4"/></svg></span>`;
  }
  if (brand === 'dropbox') {
    return `<span class="savu-st-badge" style="background:#0061ff;color:#fff;"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M7.5 3 2 6.6l5.5 3.6L12 6.6 7.5 3Zm9 0L12 6.6l4.5 3.6L22 6.6 16.5 3ZM2 13.8l5.5 3.6L12 13.8l-4.5-3.6L2 13.8Zm14.5-3.6L12 13.8l4.5 3.6 5.5-3.6-5.5-3.6ZM12 15.1l-4.5 3.6-1.5-1v1.2L12 22l6-3.1v-1.2l-1.5 1-4.5-3.6Z"/></svg></span>`;
  }
  if (brand === 'onedrive') {
    return `<span class="savu-st-badge" style="background:#0078d4;color:#fff;">OD</span>`;
  }
  if (brand === 'baidu') {
    return `<span class="savu-st-badge" style="background:#06a7ff;color:#fff;">BD</span>`;
  }
  if (brand === 'ugreen') {
    return `<span class="savu-st-badge" style="background:#009c6b;color:#fff;">UG</span>`;
  }
  if (brand === 'fnos') {
    return `<span class="savu-st-badge" style="background:#ff5a36;color:#fff;">fn</span>`;
  }
  if (brand === 'synology') {
    return `<span class="savu-st-badge" style="background:#2563eb;color:#fff;">SY</span>`;
  }
  if (brand === 'zspace') {
    return `<span class="savu-st-badge" style="background:#0ea5e9;color:#fff;">Z</span>`;
  }
  if (brand === 'nextcloud') {
    return `<span class="savu-st-badge" style="background:#0082c9;color:#fff;">NC</span>`;
  }
  if (brand === 'local') {
    return `<span class="savu-st-badge" style="background:#176249;color:#fff;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg></span>`;
  }
  return `<span class="savu-st-badge" style="background:#334155;color:#fff;">WD</span>`;
}

/** Shared search bar widget used across Shadow DOM file/folder modals to prevent markup/CSS drift */
export function createTreeSearchBar(opts: {
  value: string;
  placeholder: string;
  onInput: (nextValue: string) => void;
}): { wrap: HTMLDivElement; input: HTMLInputElement } {
  const wrap = document.createElement('div');
  wrap.className = 'savu-tree-search-wrap';
  const ico = document.createElement('span');
  ico.className = 'savu-tree-search-ico';
  ico.innerHTML = SVG_SEARCH;
  const input = document.createElement('input');
  input.type = 'text';
  input.value = opts.value;
  input.placeholder = opts.placeholder;
  input.oninput = () => opts.onInput(input.value);
  wrap.append(ico, input);
  return { wrap, input };
}
