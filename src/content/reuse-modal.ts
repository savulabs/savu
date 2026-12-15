import { isRemoteStorageProfile } from '../lib/cloud/registry';
import { t } from '../lib/i18n';
import { deliverFilesToInput, type UploadAnchorMatch } from '../lib/media/upload-anchor';
import type { WebDavEntry } from '../lib/types';
import type { ContentCtx } from './context';

// In-page NAS / Cloud File Picker Modal (opened from Upload Hover Chip or Opt-in Upload Interception)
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
  const closeModal = (cancelFsa = true) => {
    ctx.modalMaskEl.classList.remove('visible');
    if (cancelFsa && opts?.fsaReqId && !settled) {
      settled = true;
      window.dispatchEvent(
        new CustomEvent('savu-fsa-cancel', { detail: { reqId: opts.fsaReqId } }),
      );
    }
  };

  ctx.modalMaskEl.innerHTML = '';
  const modal = document.createElement('div');
  modal.className = 'savu-modal';
  modal.style.maxWidth = '520px';

  const head = document.createElement('div');
  head.className = 'savu-modal-head';
  head.innerHTML = `<span>${t(curLoc, 'cs.pickerTitle')}</span>`;
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '✕';
  closeBtn.onclick = () => closeModal(true);
  head.appendChild(closeBtn);

  const body = document.createElement('div');
  body.className = 'savu-modal-body';

  if (opts?.showLocalFallback) {
    const localBtn = document.createElement('button');
    localBtn.className = 'savu-btn-secondary';
    localBtn.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;width:100%;padding:10px 12px;border:1px solid #176249;background:#e3eee8;color:#17251f;border-radius:9px;cursor:pointer;text-align:left;';
    localBtn.innerHTML = `<span style="display:flex;flex-direction:column;gap:2px;"><strong style="font-size:12.5px;color:#176249;">${t(curLoc, 'cs.pickerLocalFallback')}</strong><small style="font-size:11px;color:#4d5e56;">${t(curLoc, 'cs.pickerLocalFallbackSub')}</small></span><span style="font-size:13px;color:#176249;font-weight:700;">→</span>`;
    localBtn.onclick = (ev) => {
      ev.stopPropagation();
      settled = true;
      closeModal(false);
      if (opts.fsaReqId) {
        window.dispatchEvent(
          new CustomEvent('savu-fsa-fallback', { detail: { reqId: opts.fsaReqId } }),
        );
        return;
      }
      const target = match?.input ?? null;
      const token = opts.interceptToken || target?.getAttribute('data-savu-upload-token');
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
    body.appendChild(localBtn);
  }

  if (remoteStorages.length === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.style.cssText = 'padding:16px;text-align:center;color:#4d5e56;font-size:12px;';
    emptyBox.textContent = t(curLoc, 'cs.pickerEmpty');
    body.appendChild(emptyBox);
  } else {
    let currentStorage = remoteStorages.find((s) => s.isDefault) || remoteStorages[0];
    let currentDir = currentStorage.defaultDir || '/';
    const listWrap = document.createElement('div');
    listWrap.style.cssText = 'display:flex;flex-direction:column;gap:6px;';

    const loadDir = async (dir: string) => {
      currentDir = dir;
      listWrap.innerHTML = `<div style="padding:16px;text-align:center;color:#4d5e56;">${t(curLoc, 'cs.pickerLoading', { storage: currentStorage.name, dir })}</div>`;
      const res = await chrome.runtime.sendMessage({
        type: 'SAVU_WEBDAV_LIST',
        payload: { storageId: currentStorage.id, dir },
      });
      if (!res?.ok) {
        listWrap.innerHTML = `<div style="color:#b91c1c;">${t(curLoc, 'cs.pickerReadFail', { error: res?.error || t(curLoc, 'common.unknownError') })}</div>`;
        return;
      }
      listWrap.innerHTML = '';
      if (currentDir !== '/') {
        const upBtn = document.createElement('button');
        upBtn.className = 'savu-btn-secondary';
        upBtn.textContent = t(curLoc, 'browser.goUp');
        upBtn.onclick = () => loadDir(currentDir.replace(/\/[^/]+\/?$/, '') || '/');
        listWrap.appendChild(upBtn);
      }
      for (const entry of (res.entries || []) as WebDavEntry[]) {
        const row = document.createElement('div');
        row.style.cssText =
          'display:flex;align-items:center;justify-content:space-between;background:#fff;border:1px solid #cbd8d0;border-radius:8px;padding:8px 10px;font-size:12px;';
        const title = document.createElement('span');
        title.textContent = `${entry.isDir ? '📁' : '📄'} ${entry.name}`;
        row.appendChild(title);
        const act = document.createElement('button');
        act.className = entry.isDir ? 'savu-btn-secondary' : 'savu-btn-primary';
        act.textContent = entry.isDir ? t(curLoc, 'cs.pickerOpen') : t(curLoc, 'cs.pickerDeliver');
        act.onclick = async () => {
          if (entry.isDir) {
            loadDir(entry.path);
            return;
          }
          act.textContent = t(curLoc, 'cs.pickerReading');
          const readRes = await chrome.runtime.sendMessage({
            type: 'SAVU_WEBDAV_READ_FILE',
            payload: { storageId: currentStorage.id, path: entry.path },
          });
          if (!readRes?.ok) {
            ctx.showToast(
              t(curLoc, 'cs.pickerReadFail', {
                error: readRes?.error || t(curLoc, 'common.unknownError'),
              }),
            );
            act.textContent = t(curLoc, 'cs.pickerDeliver');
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
        };
        row.appendChild(act);
        listWrap.appendChild(row);
      }
    };

    const stSelect = document.createElement('select');
    stSelect.style.cssText =
      'border:1px solid #cbd8d0;border-radius:7px;padding:6px 8px;background:#fff;font-size:12px;';
    for (const st of remoteStorages) {
      const opt = document.createElement('option');
      opt.value = st.id;
      opt.textContent = `${st.name} (${st.defaultDir || '/'})`;
      stSelect.appendChild(opt);
    }
    stSelect.value = currentStorage.id;
    stSelect.onchange = () => {
      currentStorage = remoteStorages.find((s) => s.id === stSelect.value) || remoteStorages[0];
      loadDir(currentStorage.defaultDir || '/');
    };
    body.append(stSelect, listWrap);
    loadDir(currentDir);
  }

  modal.append(head, body);
  if (opts?.showLocalFallback) {
    const hint = document.createElement('div');
    hint.style.cssText =
      'padding:8px 14px;border-top:1px solid #e6eee9;background:#f8faf8;font-size:11px;color:#4d5e56;';
    hint.textContent = t(curLoc, 'cs.pickerInterceptHint');
    modal.appendChild(hint);
  }
  ctx.modalMaskEl.appendChild(modal);
  ctx.modalMaskEl.classList.add('visible');
}
