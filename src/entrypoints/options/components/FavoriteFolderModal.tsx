import React, { useEffect, useState } from 'react';
import { Folder, Star, X } from 'lucide-react';
import { BrandLogo } from '../../../components/BrandLogo';
import { FolderTree } from '../../../components/FolderTree';
import { isRemoteStorageProfile } from '../../../lib/cloud/registry';
import { getStorageDisplayName, t } from '../../../lib/i18n';
import type { FavoriteFolder, ResolvedLocale, StorageProfile } from '../../../lib/types';

interface FavoriteFolderModalProps {
  storages: StorageProfile[];
  editing: FavoriteFolder | null;
  locale: ResolvedLocale;
  onSave: (fav: FavoriteFolder) => Promise<void>;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function defaultAliasFromPath(dir: string, storageName: string): string {
  const clean = (dir || '').replace(/^\/+|\/+$/g, '');
  if (!clean) return storageName;
  const parts = clean.split('/').filter(Boolean);
  return parts[parts.length - 1] || storageName;
}

export function FavoriteFolderModal({
  storages,
  editing,
  locale,
  onSave,
  onClose,
  onNotify,
}: FavoriteFolderModalProps) {
  const defaultStorage = storages.find((s) => s.isDefault) ?? storages[0];
  const [storageId, setStorageId] = useState(editing?.storageId || defaultStorage?.id || '');
  const selectedStorage = storages.find((s) => s.id === storageId) ?? defaultStorage;
  const [dir, setDir] = useState(
    editing?.dir ?? (selectedStorage?.kind === 'local' ? selectedStorage.defaultDir || 'Savu' : '/'),
  );
  const [label, setLabel] = useState(editing?.label ?? '');
  const [labelTouched, setLabelTouched] = useState(Boolean(editing?.label));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedStorage) return;
    if (!labelTouched) {
      setLabel(defaultAliasFromPath(dir, getStorageDisplayName(selectedStorage, locale)));
    }
  }, [dir, selectedStorage, labelTouched, locale]);

  const handleStorageChange = (nextId: string) => {
    setStorageId(nextId);
    const nextStorage = storages.find((s) => s.id === nextId);
    if (!nextStorage) return;
    const nextDir = nextStorage.kind === 'local' ? nextStorage.defaultDir || 'Savu' : nextStorage.defaultDir || '/';
    setDir(nextDir);
    setError(null);
    if (!labelTouched) {
      setLabel(defaultAliasFromPath(nextDir, getStorageDisplayName(nextStorage, locale)));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStorage) return;
    const finalLabel = label.trim();
    if (!finalLabel) {
      setError(t(locale, 'favModal.labelRequired'));
      return;
    }
    const finalDir =
      selectedStorage.kind === 'local'
        ? dir.trim().replace(/^\/+|\/+$/g, '') || 'Savu'
        : dir.trim() || '/';

    setSaving(true);
    setError(null);
    try {
      await onSave({
        id: editing?.id || `fav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: finalLabel,
        storageId: selectedStorage.id,
        dir: finalDir,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const isRemote = isRemoteStorageProfile(selectedStorage);

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-[#17251f]/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90vh] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#cbd8d0] px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#17251f]">
            <Star className="h-4 w-4 text-[#176249]" />
            <span>{editing ? t(locale, 'favModal.editTitle') : t(locale, 'favModal.addTitle')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#4d5e56] hover:bg-[#e3eee8] hover:text-[#17251f]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Step 1: Storage Picker */}
          <div>
            <div className="mb-2 text-xs font-bold text-[#17251f]">
              {t(locale, 'favModal.step1Storage')}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {storages.map((st) => {
                const active = st.id === selectedStorage?.id;
                const name = getStorageDisplayName(st, locale);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleStorageChange(st.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition ${
                      active
                        ? 'border-[#176249] bg-[#eef7f2] ring-1 ring-[#176249]/30'
                        : 'border-[#cbd8d0] bg-white hover:border-[#176249]/60 hover:bg-[#f6faf8]'
                    }`}
                  >
                    <BrandLogo brand={st.brand} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#17251f]">{name}</div>
                      <div className="truncate text-[10px] text-[#5e7368]">
                        {st.defaultDir || '/'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Directory Picker (Tree for NAS/Cloud, Input for Local) */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#17251f]">
              <span>{t(locale, 'favModal.step2Dir')}</span>
              <span className="font-mono text-[11px] font-semibold text-[#176249]">{dir}</span>
            </div>
            {isRemote && selectedStorage ? (
              <FolderTree
                source={{ storageId: selectedStorage.id }}
                selectedPath={dir}
                onSelectPath={(next) => {
                  setDir(next);
                  setError(null);
                }}
                locale={locale}
                mode="folders"
                allowCreateFolder
                onNotify={onNotify}
                maxHeightClass="max-h-[250px]"
              />
            ) : (
              <div className="rounded-xl border border-[#cbd8d0] bg-[#f8faf8] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-[#4d5e56]">
                  <Folder className="h-3.5 w-3.5 text-[#176249]" />
                  <span>{t(locale, 'favModal.localDirHint')}</span>
                </div>
                <input
                  type="text"
                  value={dir}
                  onChange={(e) => setDir(e.target.value)}
                  placeholder="Savu/Design"
                  className="w-full rounded-lg border border-[#cbd8d0] bg-white px-3 py-2 font-mono text-xs text-[#17251f] outline-none focus:border-[#176249]"
                />
              </div>
            )}
          </div>

          {/* Step 3: Alias Name */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#17251f]">
              {t(locale, 'favModal.step3Alias')}
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                setLabelTouched(true);
                setError(null);
              }}
              placeholder={t(locale, 'favModal.aliasPlaceholder')}
              className="w-full rounded-lg border border-[#cbd8d0] bg-white px-3 py-2 text-xs text-[#17251f] outline-none focus:border-[#176249]"
            />
          </div>

          {error && (
            <div className="rounded-lg border-l-4 border-[#b91c1c] bg-[#fee2e2] px-3 py-2 text-xs text-[#b91c1c]">
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#cbd8d0] bg-[#f8faf8] px-5 py-3">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg border border-[#cbd8d0] bg-white px-4 py-1.5 text-xs font-semibold hover:bg-[#f2f7f4]"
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
