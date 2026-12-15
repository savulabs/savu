import React from 'react';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { BrandLogo } from '../../../components/BrandLogo';
import { getStorageDisplayName, t } from '../../../lib/i18n';
import { saveFavorites } from '../../../lib/storage';
import type { FavoriteFolder, ResolvedLocale, StorageProfile } from '../../../lib/types';

interface FavoritesSectionProps {
  locale: ResolvedLocale;
  storages: StorageProfile[];
  favorites: FavoriteFolder[];
  onHydrate: () => Promise<void>;
  onOpenFavModal: (editing: FavoriteFolder | null) => void;
}

export function FavoritesSection({
  locale,
  storages,
  favorites,
  onHydrate,
  onOpenFavModal,
}: FavoritesSectionProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#17251f]">
            {t(locale, 'options.navFavorites')}
          </h1>
          <p className="mt-1 text-xs text-[#5e7368]">{t(locale, 'options.favoritesDesc')}</p>
        </div>
        <button
          type="button"
          onClick={() => onOpenFavModal(null)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#176249] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#124f3a]"
        >
          <Plus className="h-4 w-4" />
          {t(locale, 'storage.addFavorite')}
        </button>
      </div>

      {favorites.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd8d0] bg-white px-6 py-14 text-center">
          <Star className="mb-3 h-10 w-10 text-[#9db8aa]" />
          <div className="text-sm font-bold text-[#17251f]">
            {t(locale, 'options.favoritesEmptyTitle')}
          </div>
          <p className="mt-1 max-w-md text-xs text-[#5e7368]">
            {t(locale, 'storage.favoritesEmpty')}
          </p>
          <button
            type="button"
            onClick={() => onOpenFavModal(null)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#176249] px-4 py-2 text-xs font-bold text-white hover:bg-[#124f3a]"
          >
            <Plus className="h-4 w-4" />
            {t(locale, 'storage.addFavorite')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {favorites.map((fav, index) => {
            const st = storages.find((s) => s.id === fav.storageId);
            return (
              <div
                key={fav.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#d5e2db] bg-white p-4 transition hover:border-[#176249]/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {st ? (
                    <BrandLogo brand={st.brand} />
                  ) : (
                    <div className="grid h-8 w-8 place-items-center rounded-lg bg-[#edf3ef] text-[#5e7368]">
                      <Star className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-[#17251f]">{fav.label}</span>
                      {index < 5 && (
                        <span className="rounded-full bg-[#e3eee8] px-2 py-0.5 text-[10px] font-bold text-[#176249]">
                          {t(locale, 'options.dragSlotBadge')}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[11.5px] text-[#5e7368]">
                      {st ? getStorageDisplayName(st, locale) : t(locale, 'storage.unknownStorage')}{' '}
                      · {fav.dir}
                    </div>
                  </div>
                </div>

                <div className="flex flex-none items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenFavModal(fav)}
                    title={t(locale, 'common.edit')}
                    className="rounded-lg border border-[#d5e2db] bg-white p-1.5 text-[#4d5e56] hover:border-[#176249] hover:text-[#176249]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await saveFavorites(favorites.filter((f) => f.id !== fav.id));
                      await onHydrate();
                    }}
                    title={t(locale, 'common.remove')}
                    className="rounded-lg border border-[#d5e2db] bg-white p-1.5 text-[#4d5e56] hover:border-[#b91c1c] hover:text-[#b91c1c]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
