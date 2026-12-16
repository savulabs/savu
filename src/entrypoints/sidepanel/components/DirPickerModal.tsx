import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { FolderTree } from '../../../components/FolderTree';
import { t } from '../../../lib/i18n';
import type { ResolvedLocale } from '../../../lib/types';

export interface DirPickerContext {
  title: string;
  storageId?: string;
  baseUrl?: string;
  username?: string;
  password?: string;
  initialDir: string;
  disallowRoot?: boolean;
  onSelect: (chosenDir: string) => void | Promise<void>;
}

interface DirPickerModalProps {
  ctx: DirPickerContext;
  locale: ResolvedLocale;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

export function DirPickerModal({
  ctx,
  locale,
  onClose,
  onNotify,
}: DirPickerModalProps) {
  const [selectedDir, setSelectedDir] = useState(ctx.initialDir || '/');
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    setSelectedDir(ctx.initialDir || '/');
  }, [ctx.initialDir, ctx.storageId, ctx.baseUrl]);

  const isRootBlocked = Boolean(ctx.disallowRoot) && !(selectedDir || '/').replace(/\/+$/, '');

  const handleConfirm = async () => {
    if (isRootBlocked) return;
    setConfirming(true);
    try {
      await ctx.onSelect(selectedDir);
      onClose();
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-[#17251f]/50 p-3">
      <div className="flex max-h-[88vh] w-full max-w-[480px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#cbd8d0] px-4 py-3 text-xs font-bold">
          <span className="truncate">{ctx.title}</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-0.5 text-[#4d5e56] hover:bg-[#e3eee8] hover:text-[#17251f]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3">
          <FolderTree
            source={{
              storageId: ctx.storageId,
              baseUrl: ctx.baseUrl,
              username: ctx.username,
              password: ctx.password,
            }}
            selectedPath={selectedDir}
            onSelectPath={setSelectedDir}
            locale={locale}
            mode="folders"
            allowCreateFolder
            onNotify={onNotify}
            maxHeightClass="max-h-[340px]"
          />
        </div>

        {isRootBlocked && (
          <div className="border-t border-[#f3d9a4] bg-[#fef7e6] px-4 py-1.5 text-[11px] font-medium text-[#8a4b00]">
            ⚠ {t(locale, 'dirPicker.rootNotAllowed')}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-[#cbd8d0] bg-[#f8faf8] px-4 py-2.5">
          <span className="min-w-0 truncate font-mono text-[11px] text-[#176249]" title={selectedDir}>
            {t(locale, 'dirPicker.current', { dir: selectedDir })}
          </span>
          <div className="flex flex-none items-center gap-2">
            <button
              type="button"
              disabled={confirming}
              onClick={onClose}
              className="rounded-md border border-[#cbd8d0] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[#f2f7f4]"
            >
              {t(locale, 'common.cancel')}
            </button>
            <button
              type="button"
              disabled={confirming || isRootBlocked}
              onClick={handleConfirm}
              className="rounded-md bg-[#176249] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#124f3a] disabled:opacity-60"
            >
              {t(locale, 'dirPicker.confirm')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
