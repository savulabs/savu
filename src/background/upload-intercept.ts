/**
 * Self-contained MAIN-world hook injected ONLY on tabs where opt-in upload interception is enabled.
 * Covers all programmatic upload triggers that static DOM listeners miss:
 * 1) HTMLElement.prototype.click on <input type="file"> (connected, detached, or inside Shadow DOM)
 * 2) HTMLInputElement.prototype.showPicker()
 * 3) window.showOpenFilePicker() (File System Access API)
 */
function installUploadInterceptMainHook() {
  const win = window as unknown as {
    __SAVU_UPLOAD_HOOK_VERSION__?: number;
    __SAVU_UPLOAD_HOOK_CLEANUP__?: () => void;
    __SAVU_UPLOAD_INTERCEPT_ENABLED__?: boolean;
    showOpenFilePicker?: (options?: unknown) => Promise<unknown[]>;
  };
  const HOOK_VERSION = 3;
  win.__SAVU_UPLOAD_INTERCEPT_ENABLED__ = true;
  if (win.__SAVU_UPLOAD_HOOK_VERSION__ === HOOK_VERSION) return;
  if (typeof win.__SAVU_UPLOAD_HOOK_CLEANUP__ === 'function') {
    try {
      win.__SAVU_UPLOAD_HOOK_CLEANUP__();
    } catch {
      // ignore
    }
  }
  win.__SAVU_UPLOAD_HOOK_VERSION__ = HOOK_VERSION;

  const bypassed = new WeakSet<HTMLInputElement>();
  const interceptedInputs = new Map<string, HTMLInputElement>();
  const pendingFsa = new Map<
    string,
    {
      resolve: (handles: unknown[]) => void;
      reject: (err: unknown) => void;
      options?: unknown;
    }
  >();

  const origClick = HTMLElement.prototype.click;
  const origShowPicker = (
    HTMLInputElement.prototype as HTMLInputElement & { showPicker?: () => void }
  ).showPicker;
  const origShowOpenFilePicker =
    typeof win.showOpenFilePicker === 'function' ? win.showOpenFilePicker : undefined;

  const decodeFile = (f: { name: string; mime: string; base64: string }): File => {
    const bin = atob(f.base64);
    const bytes = new Uint8Array(bin.length);
    for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
    return new File([bytes], f.name, { type: f.mime || 'application/octet-stream' });
  };

  const onState = (ev: Event) => {
    const detail = (ev as CustomEvent<{ enabled?: boolean }>).detail;
    win.__SAVU_UPLOAD_INTERCEPT_ENABLED__ = Boolean(detail?.enabled);
  };

  const onBypassInput = (ev: Event) => {
    const detail = (ev as CustomEvent<{ token?: string }>).detail;
    if (!detail?.token) return;
    const el =
      interceptedInputs.get(detail.token) ??
      document.querySelector<HTMLInputElement>(
        `input[data-savu-upload-token="${CSS.escape(detail.token)}"]`,
      );
    if (el) {
      interceptedInputs.delete(detail.token);
      bypassed.add(el);
      try {
        el.setAttribute('data-savu-bypass-once', '1');
      } catch {
        // ignore
      }
      origClick.call(el);
      window.setTimeout(() => {
        try {
          el.removeAttribute('data-savu-bypass-once');
        } catch {
          // ignore
        }
      }, 500);
    }
  };

  const onDeliverInput = (ev: Event) => {
    const detail = (
      ev as CustomEvent<{
        token?: string;
        files?: Array<{ name: string; mime: string; base64: string }>;
      }>
    ).detail;
    if (!detail?.token || !detail.files?.length) return;
    const el =
      interceptedInputs.get(detail.token) ??
      document.querySelector<HTMLInputElement>(
        `input[data-savu-upload-token="${CSS.escape(detail.token)}"]`,
      );
    if (!el || el.disabled) {
      window.dispatchEvent(
        new CustomEvent('savu-deliver-intercepted-result', {
          detail: { token: detail.token, ok: false, count: 0 },
        }),
      );
      return;
    }
    const dt = new DataTransfer();
    const maxFiles = el.multiple ? detail.files.length : 1;
    for (let i = 0; i < maxFiles; i++) {
      dt.items.add(decodeFile(detail.files[i]));
    }
    const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files')?.set;
    if (nativeSetter) {
      nativeSetter.call(el, dt.files);
    } else {
      el.files = dt.files;
    }
    el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    interceptedInputs.delete(detail.token);
    window.dispatchEvent(
      new CustomEvent('savu-deliver-intercepted-result', {
        detail: { token: detail.token, ok: true, count: maxFiles },
      }),
    );
  };

  const onFsaResolve = (ev: Event) => {
    const detail = (
      ev as CustomEvent<{
        reqId?: string;
        files?: Array<{ name: string; mime: string; base64: string }>;
      }>
    ).detail;
    if (!detail?.reqId) return;
    const pending = pendingFsa.get(detail.reqId);
    if (!pending) return;
    pendingFsa.delete(detail.reqId);
    const handles = (detail.files ?? []).map((f) => {
      const file = decodeFile(f);
      return {
        kind: 'file',
        name: file.name,
        getFile: async () => file,
        isSameEntry: async () => false,
        queryPermission: async () => 'granted',
        requestPermission: async () => 'granted',
      };
    });
    pending.resolve(handles);
  };

  const onFsaFallback = (ev: Event) => {
    const detail = (ev as CustomEvent<{ reqId?: string }>).detail;
    if (!detail?.reqId) return;
    const pending = pendingFsa.get(detail.reqId);
    if (!pending) return;
    pendingFsa.delete(detail.reqId);
    if (!origShowOpenFilePicker) {
      pending.reject(new DOMException('File picker unavailable', 'AbortError'));
      return;
    }
    origShowOpenFilePicker.call(window, pending.options).then(pending.resolve, pending.reject);
  };

  const onFsaCancel = (ev: Event) => {
    const detail = (ev as CustomEvent<{ reqId?: string }>).detail;
    if (!detail?.reqId) return;
    const pending = pendingFsa.get(detail.reqId);
    if (!pending) return;
    pendingFsa.delete(detail.reqId);
    pending.reject(new DOMException('The user aborted a request.', 'AbortError'));
  };

  window.addEventListener('savu-upload-intercept-state', onState);
  window.addEventListener('savu-bypass-file-input', onBypassInput);
  window.addEventListener('savu-deliver-intercepted-input', onDeliverInput);
  window.addEventListener('savu-fsa-resolve', onFsaResolve);
  window.addEventListener('savu-fsa-fallback', onFsaFallback);
  window.addEventListener('savu-fsa-cancel', onFsaCancel);

  const interceptInput = (input: HTMLInputElement) => {
    const token = `savu_up_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    interceptedInputs.set(token, input);
    try {
      input.setAttribute('data-savu-upload-token', token);
    } catch {
      // ignore
    }
    if (!input.isConnected) {
      input.setAttribute('data-savu-temp-mounted', '1');
      input.style.setProperty('position', 'fixed', 'important');
      input.style.setProperty('left', '-9999px', 'important');
      input.style.setProperty('top', '-9999px', 'important');
      input.style.setProperty('width', '1px', 'important');
      input.style.setProperty('height', '1px', 'important');
      input.style.setProperty('opacity', '0', 'important');
      input.style.setProperty('pointer-events', 'none', 'important');
      (document.body || document.documentElement).appendChild(input);
    }
    window.dispatchEvent(new CustomEvent('savu-intercepted-file-input', { detail: { token } }));
  };

  HTMLElement.prototype.click = function (...args: []) {
    if (
      win.__SAVU_UPLOAD_INTERCEPT_ENABLED__ &&
      this instanceof HTMLInputElement &&
      this.type === 'file' &&
      !this.disabled
    ) {
      if (bypassed.has(this)) {
        bypassed.delete(this);
        return origClick.apply(this, args);
      }
      interceptInput(this);
      return;
    }
    return origClick.apply(this, args);
  };

  if (typeof origShowPicker === 'function') {
    (
      HTMLInputElement.prototype as HTMLInputElement & { showPicker?: () => void }
    ).showPicker = function (...args: []) {
      if (
        win.__SAVU_UPLOAD_INTERCEPT_ENABLED__ &&
        this instanceof HTMLInputElement &&
        this.type === 'file' &&
        !this.disabled
      ) {
        if (bypassed.has(this)) {
          bypassed.delete(this);
          return origShowPicker.apply(this, args);
        }
        interceptInput(this);
        return;
      }
      return origShowPicker.apply(this, args);
    };
  }

  if (origShowOpenFilePicker) {
    win.showOpenFilePicker = function (options?: unknown) {
      if (!win.__SAVU_UPLOAD_INTERCEPT_ENABLED__) {
        return origShowOpenFilePicker.call(window, options);
      }
      return new Promise((resolve, reject) => {
        const reqId = `savu_fsa_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        pendingFsa.set(reqId, { resolve, reject, options });
        window.dispatchEvent(
          new CustomEvent('savu-intercepted-fsa-picker', {
            detail: { reqId },
          }),
        );
      });
    };
  }

  win.__SAVU_UPLOAD_HOOK_CLEANUP__ = () => {
    HTMLElement.prototype.click = origClick;
    if (typeof origShowPicker === 'function') {
      (
        HTMLInputElement.prototype as HTMLInputElement & { showPicker?: () => void }
      ).showPicker = origShowPicker;
    }
    if (origShowOpenFilePicker) {
      win.showOpenFilePicker = origShowOpenFilePicker;
    }
    window.removeEventListener('savu-upload-intercept-state', onState);
    window.removeEventListener('savu-bypass-file-input', onBypassInput);
    window.removeEventListener('savu-deliver-intercepted-input', onDeliverInput);
    window.removeEventListener('savu-fsa-resolve', onFsaResolve);
    window.removeEventListener('savu-fsa-fallback', onFsaFallback);
    window.removeEventListener('savu-fsa-cancel', onFsaCancel);
  };
}

export async function ensureUploadInterceptMainHook(tabId: number): Promise<void> {
  if (!chrome.scripting?.executeScript) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: installUploadInterceptMainHook,
    });
  } catch {
    // Ignore restricted pages (chrome://, Chrome Web Store, etc.)
  }
}
