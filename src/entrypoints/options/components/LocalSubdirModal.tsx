import React, { useEffect, useRef, useState } from 'react';
import { Folder, X } from 'lucide-react';
import { t } from '../../../lib/i18n';
import type { ResolvedLocale } from '../../../lib/types';

interface LocalSubdirModalProps {
  initialDir: string;
  locale: ResolvedLocale;
  onSave: (dir: string) => Promise<void>;
  onClose: () => void;
}

export function LocalSubdirModal({
  initialDir,
  locale,
  onSave,
  onClose,
}: LocalSubdirModalProps) {
  const [dir, setDir] = useState(initialDir);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(dir.trim().replace(/^\/+|\/+$/g, ''));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-[#17251f]/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[420px] overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#cbd8d0] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#17251f]">
            <Folder className="h-4 w-4 text-[#176249]" />
            <span>{t(locale, 'storage.changeSubdir')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#4d5e56] hover:bg-[#e3eee8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 p-4">
          <div className="text-xs text-[#4d5e56]">{t(locale, 'storage.promptLocalSubdir')}</div>
          <input
            ref={inputRef}
            type="text"
            value={dir}
            onChange={(e) => setDir(e.target.value)}
            placeholder="Savu"
            className="w-full rounded-lg border border-[#cbd8d0] bg-white px-3 py-2 font-mono text-xs text-[#17251f] outline-none focus:border-[#176249]"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-[#cbd8d0] bg-[#f8faf8] px-4 py-3">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg border border-[#cbd8d0] bg-white px-3.5 py-1.5 text-xs font-semibold"
          >
            {t(locale, 'common.cancel')}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#176249] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#124f3a] disabled:opacity-60"
          >
            {t(locale, 'favModal.saveBtn')}
          </button>
        </div>
      </form>
    </div>
  );
}
