import React from 'react';
import { ExternalLink, Folder, FolderOpen } from 'lucide-react';
import { BrandLogo } from '../../../components/BrandLogo';
import { getCloudProvider, isSupportedCloudBrand } from '../../../lib/cloud/registry';
import { getDocLink } from '../../../lib/docs-links';
import {
  getCloudPresetLocalized,
  getNasPresetLocalized,
  getStorageDisplayName,
  t,
} from '../../../lib/i18n';
import {
  getStorageHomeUrl,
  removeStorage,
  setDefaultStorage,
  upsertStorage,
} from '../../../lib/storage';
import {
  CLOUD_BRAND_PRESETS,
  NAS_BRAND_PRESETS,
  type NasBrandPreset,
  type ResolvedLocale,
  type StorageProfile,
} from '../../../lib/types';
import type { AuthModalCloudBrand } from '../../sidepanel/components/CloudAuthModal';
import type { DirPickerContext } from '../../sidepanel/components/DirPickerModal';

interface StorageSectionProps {
  locale: ResolvedLocale;
  storages: StorageProfile[];
  showWelcome: boolean;
  onDismissWelcome: () => void;
  onHydrate: () => Promise<void>;
  onNotify: (msg: string) => void;
  onOpenDirPicker: (ctx: DirPickerContext) => void;
  onEditLocalSubdir: (storage: StorageProfile) => void;
  onOpenStorageHome: (storage: StorageProfile) => void;
  onOpenNasModal: (state: { preset: NasBrandPreset; editing: StorageProfile | null }) => void;
  onOpenCloudAuthModal: (brand: AuthModalCloudBrand, existing?: StorageProfile) => void;
}

export function StorageSection({
  locale,
  storages,
  showWelcome,
  onDismissWelcome,
  onHydrate,
  onNotify,
  onOpenDirPicker,
  onEditLocalSubdir,
  onOpenStorageHome,
  onOpenNasModal,
  onOpenCloudAuthModal,
}: StorageSectionProps) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#17251f]">
            {t(locale, 'options.navStorage')}
          </h1>
          <p className="mt-1 text-xs text-[#5e7368]">{t(locale, 'options.storageDesc')}</p>
        </div>
      </div>

      {showWelcome && (
        <section className="rounded-2xl border border-[#8fd1b5] bg-gradient-to-br from-[#eef9f3] via-white to-[#f3fbf7] p-5 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#14533e]">
                {t(locale, 'onboard.welcomeTitle')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#425c50]">
                {t(locale, 'onboard.welcomeDesc')}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissWelcome}
              className="flex-none rounded-lg border border-[#b9d9c9] bg-white px-3 py-1.5 text-xs font-semibold text-[#176249] hover:bg-[#e5f2eb]"
            >
              {t(locale, 'onboard.dismiss')}
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-[#d6e7de] bg-white/90 p-3">
              <div className="text-xs font-bold text-[#17251f]">
                {t(locale, 'onboard.step1Title')}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#5e7368]">
                {t(locale, 'onboard.step1Desc')}
              </p>
            </div>
            <div className="rounded-xl border border-[#d6e7de] bg-white/90 p-3">
              <div className="text-xs font-bold text-[#17251f]">
                {t(locale, 'onboard.step2Title')}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#5e7368]">
                {t(locale, 'onboard.step2Desc')}
              </p>
            </div>
            <div className="rounded-xl border border-[#d6e7de] bg-white/90 p-3">
              <div className="text-xs font-bold text-[#17251f]">
                {t(locale, 'onboard.step3Title')}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#5e7368]">
                {t(locale, 'onboard.step3Desc')}
              </p>
              <a
                href={getDocLink('docs', locale)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex text-[11px] font-bold text-[#176249] hover:underline"
              >
                {t(locale, 'onboard.openDocs')}
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Connected Storages */}
      <section className="space-y-3">
        <div className="text-xs font-bold tracking-wide text-[#4d5e56] uppercase">
          {t(locale, 'storage.connectedTitle')}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {storages.map((st) => {
            const displayName = getStorageDisplayName(st, locale);
            const homeUrl = getStorageHomeUrl(st);
            const cloudProvider = st.kind === 'cloud' ? getCloudProvider(st.brand) : undefined;
            const accountHint = cloudProvider?.getAccountHint(st);

            return (
              <div
                key={st.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  st.isDefault
                    ? 'border-[#176249] bg-[#f1f9f4] shadow-xs'
                    : 'border-[#d5e2db] bg-white hover:border-[#a7c4b5]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <BrandLogo brand={st.brand} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-[#17251f]">
                        <span className="truncate text-sm">{displayName}</span>
                        {st.kind === 'webdav' && (
                          <span className="rounded bg-[#e3eee8] px-1.5 py-0.5 text-[10px] font-bold text-[#176249]">
                            {st.webdav?.baseUrl.startsWith('https') ? 'HTTPS' : 'HTTP'}
                          </span>
                        )}
                        {cloudProvider && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              st.status === 'auth_expired'
                                ? 'bg-[#fee2e2] text-[#b91c1c]'
                                : cloudProvider.theme.badgeCls
                            }`}
                          >
                            {st.status === 'auth_expired'
                              ? t(locale, 'storage.authExpired')
                              : 'OAuth'}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-[#5e7368]">
                        {t(locale, 'storage.dirLabel', { dir: st.defaultDir || '/' })}
                        {accountHint ? ` · ${accountHint}` : ''}
                      </div>
                      {st.kind === 'webdav' && !(st.defaultDir || '/').replace(/\/+$/, '') && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-[#fef7e6] px-2 py-0.5 text-[10.5px] font-semibold text-[#8a4b00]">
                          ⚠ {t(locale, 'nas.rootDirWarning')}
                        </div>
                      )}
                    </div>
                  </div>

                  {st.isDefault ? (
                    <span className="flex-none rounded-full bg-[#176249] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                      {t(locale, 'storage.defaultBadge')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        await setDefaultStorage(st.id);
                        await onHydrate();
                        onNotify(t(locale, 'storage.defaultSwitched', { name: displayName }));
                      }}
                      className="flex-none rounded-lg border border-[#176249] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#176249] hover:bg-[#176249] hover:text-white"
                    >
                      {t(locale, 'storage.setDefault')}
                    </button>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#e6eee9] pt-3">
                  {(st.kind === 'webdav' || Boolean(cloudProvider)) && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenDirPicker({
                          title: t(locale, 'dirPicker.pickDefaultTitle', { name: displayName }),
                          storageId: st.id,
                          initialDir: st.defaultDir || '/',
                          disallowRoot: st.kind === 'webdav' && st.brand !== 'custom',
                          onSelect: async (chosen) => {
                            await upsertStorage(
                              { ...st, defaultDir: chosen, readOnly: false },
                              st.isDefault,
                            );
                            await onHydrate();
                            onNotify(t(locale, 'storage.dirUpdated', { dir: chosen }));
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cbd8d0] bg-white px-2.5 py-1 text-[11.5px] font-semibold hover:border-[#176249] hover:bg-[#e3eee8]"
                    >
                      <Folder className="h-3.5 w-3.5 text-[#176249]" />
                      {t(locale, 'storage.pickDefaultDir')}
                    </button>
                  )}

                  {st.kind === 'local' && (
                    <button
                      type="button"
                      onClick={() => onEditLocalSubdir(st)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cbd8d0] bg-white px-2.5 py-1 text-[11.5px] font-semibold hover:border-[#176249] hover:bg-[#e3eee8]"
                    >
                      <Folder className="h-3.5 w-3.5 text-[#176249]" />
                      {t(locale, 'storage.changeSubdir')}
                    </button>
                  )}

                  {(homeUrl || st.kind === 'local') && (
                    <button
                      type="button"
                      title={homeUrl || undefined}
                      onClick={() => onOpenStorageHome(st)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cbd8d0] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#176249] hover:bg-[#e3eee8]"
                    >
                      {st.kind === 'local' ? (
                        <FolderOpen className="h-3.5 w-3.5" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5" />
                      )}
                      {st.kind === 'local'
                        ? t(locale, 'storage.openLocalDownloads')
                        : t(locale, 'storage.openHome')}
                    </button>
                  )}

                  {st.kind === 'webdav' && (
                    <button
                      type="button"
                      onClick={() => {
                        const preset =
                          NAS_BRAND_PRESETS.find((p) => p.brand === st.brand) ??
                          NAS_BRAND_PRESETS[NAS_BRAND_PRESETS.length - 1];
                        onOpenNasModal({ preset, editing: st });
                      }}
                      className="rounded-lg border border-[#cbd8d0] bg-white px-2.5 py-1 text-[11.5px] hover:bg-[#e3eee8]"
                    >
                      {t(locale, 'common.edit')}
                    </button>
                  )}

                  {cloudProvider && (
                    <button
                      type="button"
                      onClick={() => onOpenCloudAuthModal(cloudProvider.brand, st)}
                      className="rounded-lg border border-[#cbd8d0] bg-white px-2.5 py-1 text-[11.5px] hover:bg-[#e3eee8]"
                    >
                      {t(locale, 'storage.reauth')}
                    </button>
                  )}

                  {st.kind !== 'local' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await removeStorage(st.id);
                        await onHydrate();
                      }}
                      className="ml-auto text-[11.5px] font-semibold text-[#b91c1c] hover:underline"
                    >
                      {t(locale, 'common.remove')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add Private NAS */}
      <section className="space-y-3 rounded-2xl border border-[#d5e2db] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#17251f]">{t(locale, 'storage.addNasTitle')}</h2>
            <p className="text-[11.5px] text-[#5e7368]">{t(locale, 'options.addNasHint')}</p>
          </div>
          <a
            href={getDocLink('nas', locale)}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-[#176249] hover:underline"
          >
            📖 {t(locale, 'storage.viewGuide')}
          </a>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {NAS_BRAND_PRESETS.map((preset) => {
            const loc = getNasPresetLocalized(preset.brand, locale);
            return (
              <button
                key={preset.brand}
                type="button"
                onClick={() => onOpenNasModal({ preset, editing: null })}
                className="flex items-center gap-3 rounded-xl border border-[#d5e2db] bg-[#fafcfb] p-3 text-left transition hover:border-[#176249] hover:bg-[#eef7f2]"
              >
                <BrandLogo brand={preset.brand} />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#17251f]">{loc.name}</div>
                  <div className="text-[10.5px] text-[#5e7368]">
                    HTTP {preset.defaultHttpPort} / {preset.defaultHttpsPort}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Add Cloud Drives */}
      <section className="space-y-3 rounded-2xl border border-[#d5e2db] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#17251f]">{t(locale, 'storage.cloudTitle')}</h2>
            <p className="text-[11.5px] text-[#5e7368]">{t(locale, 'options.addCloudHint')}</p>
          </div>
          <a
            href={getDocLink('cloud', locale)}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-[#176249] hover:underline"
          >
            📖 {t(locale, 'storage.viewGuide')}
          </a>
        </div>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
          {CLOUD_BRAND_PRESETS.map((cloud) => {
            const loc = getCloudPresetLocalized(cloud.brand, locale);
            return (
              <button
                key={cloud.brand}
                type="button"
                onClick={() => {
                  if (isSupportedCloudBrand(cloud.brand) || cloud.brand === '115') {
                    onOpenCloudAuthModal(cloud.brand);
                  } else {
                    onNotify(t(locale, 'storage.cloudComingSoon', { name: loc.name }));
                  }
                }}
                className="flex items-center gap-3 rounded-xl border border-[#d5e2db] bg-[#fafcfb] p-3 text-left transition hover:border-[#176249] hover:bg-[#eef7f2]"
              >
                <BrandLogo brand={cloud.brand} />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#17251f]">{loc.name}</div>
                  <div className="truncate text-[10.5px] text-[#5e7368]">{loc.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
