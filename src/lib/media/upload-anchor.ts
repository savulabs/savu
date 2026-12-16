import { tr } from '../i18n';

export interface UploadAnchorMatch {
  input: HTMLInputElement;
  anchor: HTMLElement;
}

function isReasonableAnchor(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width < 16 || rect.height < 14) return false;
  if (rect.width > window.innerWidth * 0.75 && rect.height > window.innerHeight * 0.65) {
    return false; // Avoid attaching to full-page containers
  }
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
    return false;
  }
  return true;
}

/**
 * Strict 4-tier structural heuristic (zero fragile copy/text matching):
 * locates the unambiguous visible clickable/dropzone anchor 1:1 bound to an <input type="file">.
 */
export function resolveUploadVisualAnchor(input: HTMLInputElement): HTMLElement | null {
  if (input.disabled) return null;

  // Tier 1: Explicit <label for="id"> or wrapping <label>
  if (input.id) {
    const explicitLabel = document.querySelector<HTMLLabelElement>(
      `label[for="${CSS.escape(input.id)}"]`,
    );
    if (explicitLabel && isReasonableAnchor(explicitLabel)) {
      return explicitLabel;
    }
  }
  const wrappingLabel = input.closest('label');
  if (wrappingLabel && isReasonableAnchor(wrappingLabel)) {
    return wrappingLabel;
  }

  // Tier 2: Visible native input itself
  if (isReasonableAnchor(input)) {
    return input;
  }

  // Tier 3: Climb up to 4 ancestors for dedicated single-input upload containers
  let parent = input.parentElement;
  for (let depth = 0; depth < 4 && parent && parent !== document.body; depth++, parent = parent.parentElement) {
    if (!isReasonableAnchor(parent)) continue;
    if (parent.querySelectorAll('input[type="file"]').length !== 1) break;
    const style = window.getComputedStyle(parent);
    const cls = (parent.className || '').toString().toLowerCase();
    const role = (parent.getAttribute('role') || '').toLowerCase();
    const looksInteractive =
      parent.tagName === 'BUTTON' ||
      parent.tagName === 'FILE-ATTACHMENT' ||
      role === 'button' ||
      style.cursor === 'pointer' ||
      /upload|dropzone|uploader|file-select|attach|drag-and-drop/.test(cls);
    if (looksInteractive) {
      return parent;
    }
  }

  // Tier 4: Dedicated single-button wrapper directly holding this single file input
  const container = input.parentElement;
  if (container && container.querySelectorAll('input[type="file"]').length === 1) {
    const buttons = container.querySelectorAll<HTMLElement>('button, [role="button"]');
    if (buttons.length === 1 && isReasonableAnchor(buttons[0])) {
      return buttons[0];
    }
  }

  return null;
}

/**
 * Find the upload anchor (if any) containing a hovered DOM element.
 */
export function findUploadMatchForTarget(target: EventTarget | null): UploadAnchorMatch | null {
  if (!(target instanceof Element)) return null;
  const inputs = document.querySelectorAll<HTMLInputElement>('input[type="file"]:not([disabled])');
  if (inputs.length === 0) return null;

  for (const input of inputs) {
    const anchor = resolveUploadVisualAnchor(input);
    if (anchor && (anchor === target || anchor.contains(target))) {
      return { input, anchor };
    }
  }
  return null;
}

/**
 * Deliver fetched File objects into a target <input type="file"> with React/Vue
 * controlled-input compatibility + optional Dropzone fallback.
 */
export function deliverFilesToInput(
  targetInput: HTMLInputElement,
  filesPayload: Array<{ name: string; mime: string; base64: string }>,
  anchorEl?: HTMLElement | null,
): { ok: boolean; count: number; error?: string } {
  if (!document.contains(targetInput) || targetInput.disabled) {
    return { ok: false, count: 0, error: tr('rt.uploadInputInvalid') };
  }

  const dt = new DataTransfer();
  const maxFiles = targetInput.multiple ? filesPayload.length : 1;
  for (let i = 0; i < maxFiles; i++) {
    const f = filesPayload[i];
    const bin = atob(f.base64);
    const bytes = new Uint8Array(bin.length);
    for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
    dt.items.add(new File([bytes], f.name, { type: f.mime || 'application/octet-stream' }));
  }

  const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files')?.set;
  if (nativeSetter) {
    nativeSetter.call(targetInput, dt.files);
  } else {
    targetInput.files = dt.files;
  }

  targetInput.dispatchEvent(new Event('input', { bubbles: true }));
  targetInput.dispatchEvent(new Event('change', { bubbles: true }));

  // Dropzone fallback if anchor looks like a dropzone container
  if (anchorEl && /dropzone|dragger|drag/i.test((anchorEl.className || '').toString())) {
    try {
      anchorEl.dispatchEvent(
        new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }),
      );
    } catch {
      // ignore if browser restricts synthetic DragEvent dataTransfer
    }
  }

  return { ok: true, count: maxFiles };
}

/**
 * Deliver files directly to the webpage element where the user dropped a file
 * dragged from the Savu Side Panel. Supports both <input type="file"> targets
 * and modern JavaScript dropzones (ChatGPT, Figma, Notion, GitHub, etc.).
 */
export function deliverFilesAtDropPoint(
  dropTarget: Element | null,
  filesPayload: Array<{ name: string; mime: string; base64: string }>,
): { ok: boolean; count: number; error?: string } {
  if (!filesPayload.length) {
    return { ok: false, count: 0, error: 'No files to deliver' };
  }

  const dt = new DataTransfer();
  for (const f of filesPayload) {
    const bin = atob(f.base64);
    const bytes = new Uint8Array(bin.length);
    for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
    dt.items.add(new File([bytes], f.name, { type: f.mime || 'application/octet-stream' }));
  }

  // 1. Check if dropTarget itself or a nearby ancestor wraps a file input
  let nearestInput: HTMLInputElement | null = null;
  if (dropTarget instanceof HTMLInputElement && dropTarget.type === 'file' && !dropTarget.disabled) {
    nearestInput = dropTarget;
  } else if (dropTarget) {
    let cur: Element | null = dropTarget;
    for (let depth = 0; depth < 6 && cur; depth++) {
      const found = cur.querySelector<HTMLInputElement>('input[type="file"]:not([disabled])');
      if (found) {
        nearestInput = found;
        break;
      }
      cur = cur.parentElement;
    }
  }

  if (nearestInput) {
    return deliverFilesToInput(
      nearestInput,
      filesPayload,
      dropTarget instanceof HTMLElement ? dropTarget : null,
    );
  }

  // 2. Dispatch real synthetic dragenter/dragover/drop events directly onto the dropTarget
  if (dropTarget instanceof HTMLElement) {
    try {
      const common: DragEventInit = { bubbles: true, cancelable: true, dataTransfer: dt };
      dropTarget.dispatchEvent(new DragEvent('dragenter', common));
      dropTarget.dispatchEvent(new DragEvent('dragover', common));
      dropTarget.dispatchEvent(new DragEvent('drop', common));
      return { ok: true, count: filesPayload.length };
    } catch {
      // Fall through to page-level file input search
    }
  }

  // 3. Fallback to first active <input type="file"> on the page
  const fallbackInput = document.querySelector<HTMLInputElement>('input[type="file"]:not([disabled])');
  if (fallbackInput) {
    return deliverFilesToInput(fallbackInput, filesPayload);
  }

  return { ok: false, count: 0, error: 'No upload target found on this page' };
}
