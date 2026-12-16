import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Globe,
  HardDrive,
  Settings as SettingsIcon,
  Star,
} from 'lucide-react';
import { getCloudProvider } from '../../lib/cloud/registry';
import { getDocLink } from '../../lib/docs-links';
import {
  LOCALE_NATIVE_LABELS,
  detectBrowserLocale,
  resolveLocale,
  setActiveRuntimeLocale,
  t,
} from '../../lib/i18n';
import {
  DEFAULT_SETTINGS,
  getFavorites,
  getRecords,
  getSettings,
  getStorageHomeUrl,
  getStorages,
  saveFavorites,
  toggleDisabledPage,
  toggleHostBlacklist,
  updateSettings,
  upsertStorage,
} from '../../lib/storage';
import type {
  FavoriteFolder,
  LanguagePreference,
  NasBrandPreset,
  SavuSettings,
  StorageProfile,
} from '../../lib/types';
import { CloudAuthModal, type AuthModalCloudBrand } from '../sidepanel/components/CloudAuthModal';
import { DirPickerModal, type DirPickerContext } from '../sidepanel/components/DirPickerModal';
import { NasConfigModal } from '../sidepanel/components/NasConfigModal';
import { FavoriteFolderModal } from './components/FavoriteFolderModal';
import { FavoritesSection } from './components/FavoritesSection';
import { LocalSubdirModal } from './components/LocalSubdirModal';
import { PreferencesSection } from './components/PreferencesSection';
import { SitesSection } from './components/SitesSection';
import { StorageSection } from './components/StorageSection';

type SectionKey = 'storage' | 'favorites' | 'preferences' | 'sites';

function resolveInitialSection(): SectionKey {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === 'favorites' || hash === 'preferences' || hash === 'sites' || hash === 'storage') {
    return hash;
  }
  return 'storage';
}

export default function OptionsApp() {
  const [section, setSection] = useState<SectionKey>(resolveInitialSection);
  const [storages, setStorages] = useState<StorageProfile[]>([]);
  const [favorites, setFavorites] = useState<FavoriteFolder[]>([]);
  const [settings, setSettings] = useState<SavuSettings>(DEFAULT_SETTINGS);
  const [toast, setToast] = useState<string | null>(null);
  const [commandKeys, setCommandKeys] = useState<Record<string, string>>({});

  // Modals
  const [nasModalState, setNasModalState] = useState<{
    preset: NasBrandPreset;
    editing: StorageProfile | null;
  } | null>(null);
  const [dirPickerCtx, setDirPickerCtx] = useState<DirPickerContext | null>(null);
  const [cloudAuthBrand, setCloudAuthBrand] = useState<AuthModalCloudBrand | null>(null);
  const [cloudSetAsDefault, setCloudSetAsDefault] = useState(true);
  const [cloudReauthStorageId, setCloudReauthStorageId] = useState<string | null>(null);
  const [cloudAuthorizing, setCloudAuthorizing] = useState(false);
  const [cloudAuthError, setCloudAuthError] = useState<string | null>(null);
  const [favModalState, setFavModalState] = useState<{
    open: boolean;
    editing: FavoriteFolder | null;
  }>({ open: false, editing: null });
  const [localSubdirEditing, setLocalSubdirEditing] = useState<StorageProfile | null>(null);

  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('welcome') === '1';
    } catch {
      return false;
    }
  });

  const locale = useMemo(() => resolveLocale(settings.language), [settings.language]);
  useEffect(() => {
    setActiveRuntimeLocale(locale);
  }, [locale]);

  const defaultStorage = useMemo(
    () => storages.find((s) => s.isDefault) ?? storages[0],
    [storages],
  );
  const browserResolvedLabel = LOCALE_NATIVE_LABELS[detectBrowserLocale()];

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  const hydrate = useCallback(async () => {
    const [st, fav, set] = await Promise.all([getStorages(), getFavorites(), getSettings()]);
    setStorages(st);
    setFavorites(fav);
    setSettings(set);
  }, []);

  useEffect(() => {
    hydrate();
    chrome.commands
      ?.getAll?.()
      .then((cmds) => {
        const map: Record<string, string> = {};
        for (const c of cmds) {
          if (c.name) map[c.name] = c.shortcut || '';
        }
        setCommandKeys(map);
      })
      .catch(() => {});

    const onStorageChange = () => hydrate();
    chrome.storage.onChanged.addListener(onStorageChange);
    const onHashChange = () => setSection(resolveInitialSection());
    window.addEventListener('hashchange', onHashChange);
    return () => {
      chrome.storage.onChanged.removeListener(onStorageChange);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [hydrate]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t(locale, 'options.pageTitle');
  }, [locale]);

  const switchSection = (next: SectionKey) => {
    setSection(next);
    window.history.replaceState(null, '', `#${next}`);
  };

  const openCloudAuthModal = (brand: AuthModalCloudBrand, existing?: StorageProfile) => {
    setCloudReauthStorageId(existing?.id ?? null);
    setCloudSetAsDefault(existing ? existing.isDefault : true);
    setCloudAuthError(null);
    setCloudAuthBrand(brand);
  };

  const handleStartCloudAuth = async () => {
    const provider = getCloudProvider(cloudAuthBrand ?? undefined);
    if (!provider) return;
    setCloudAuthorizing(true);
    setCloudAuthError(null);
    try {
      const res = await chrome.runtime.sendMessage({
        type: provider.authMessageType,
        payload: {
          storageId: cloudReauthStorageId ?? undefined,
          setAsDefault: cloudSetAsDefault,
        },
      });
      if (!res?.ok || !res.storage) {
        setCloudAuthError(res?.error || t(locale, provider.localeKeys.fail));
        return;
      }
      const connected = res.storage as StorageProfile;
      const wasReauth = Boolean(cloudReauthStorageId);
      setCloudAuthBrand(null);
      setCloudReauthStorageId(null);
      await hydrate();
      notify(t(locale, 'cloud.odConnected', { name: connected.name }));

      if (!wasReauth) {
        setDirPickerCtx({
          title: t(locale, 'dirPicker.pickDefaultTitle', { name: connected.name }),
          storageId: connected.id,
          initialDir: '/',
          onSelect: async (chosen) => {
            await upsertStorage(
              { ...connected, defaultDir: chosen, readOnly: false },
              connected.isDefault,
            );
            await hydrate();
            notify(t(locale, provider.localeKeys.dirSet, { dir: chosen }));
          },
        });
      }
    } catch (err) {
      setCloudAuthError(err instanceof Error ? err.message : String(err));
    } finally {
      setCloudAuthorizing(false);
    }
  };

  const handleLanguageChange = async (lang: LanguagePreference) => {
    await updateSettings({ language: lang });
    await chrome.runtime
      .sendMessage({ type: 'SAVU_UPDATE_SETTINGS', payload: { language: lang } })
      .catch(() => {});
    await hydrate();
  };

  const handleUpdateSettings = async (patch: Partial<SavuSettings>) => {
    await updateSettings(patch);
  };

  const handleSaveFavorite = async (fav: FavoriteFolder) => {
    const exists = favorites.some((f) => f.id === fav.id);
    const next = exists ? favorites.map((f) => (f.id === fav.id ? fav : f)) : [...favorites, fav];
    await saveFavorites(next);
    await hydrate();
    notify(t(locale, exists ? 'favModal.updated' : 'favModal.added', { label: fav.label }));
  };

  const openStorageHome = async (st: StorageProfile) => {
    const homeUrl = getStorageHomeUrl(st);
    if (homeUrl) {
      chrome.tabs.create({ url: homeUrl }).catch(() => {});
      return;
    }
    if (st.kind !== 'local') return;

    const cleanSubdir = (st.defaultDir || '')
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '')
      .toLowerCase();
    const searchDownloads = (query: chrome.downloads.DownloadQuery) =>
      new Promise<chrome.downloads.DownloadItem[]>((resolve) => {
        chrome.downloads.search(query, (items) => resolve(items || []));
      });

    try {
      if (cleanSubdir) {
        const records = await getRecords();
        const localRecs = records.filter(
          (r) =>
            r.target.storageKind === 'local' &&
            r.status === 'completed' &&
            r.downloadId !== undefined,
        );
        const dirMatches = (dirRaw: string | undefined) => {
          const norm = (dirRaw || '')
            .replace(/\\/g, '/')
            .replace(/^\/+|\/+$/g, '')
            .toLowerCase();
          return norm === cleanSubdir || norm.startsWith(`${cleanSubdir}/`);
        };
        const prioritized = [
          ...localRecs.filter((r) => dirMatches(r.target.dir)),
          ...localRecs.filter((r) => !dirMatches(r.target.dir)),
        ];
        for (const rec of prioritized.slice(0, 15)) {
          const items = await searchDownloads({ id: rec.downloadId });
          const item = items[0];
          if (item && item.exists && item.state === 'complete') {
            const normFile = (item.filename || '').replace(/\\/g, '/').toLowerCase();
            if (normFile.includes(`/${cleanSubdir}/`)) {
              chrome.downloads.show(item.id);
              return;
            }
          }
        }

        const recent = await searchDownloads({
          state: 'complete',
          exists: true,
          orderBy: ['-startTime'],
          limit: 100,
        });
        const match = recent.find((it) =>
          (it.filename || '').replace(/\\/g, '/').toLowerCase().includes(`/${cleanSubdir}/`),
        );
        if (match) {
          chrome.downloads.show(match.id);
          return;
        }
      }
      chrome.downloads.showDefaultFolder();
    } catch {
      chrome.tabs.create({ url: 'chrome://downloads' }).catch(() => {});
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f4f8f5] text-[#17251f]">
      {/* Left Fixed Navigation Sidebar */}
      <aside className="sticky top-0 flex h-screen w-64 flex-none flex-col border-r border-[#d5e2db] bg-white px-4 py-5">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <img src="/icon/32.png" alt="Savu" className="h-8 w-8 rounded-lg shadow-xs" />
          <div>
            <div className="text-base font-extrabold tracking-tight text-[#17251f]">Savu</div>
            <div className="text-[11px] font-medium text-[#5e7368]">
              {t(locale, 'options.subtitle')}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {(
            [
              ['storage', t(locale, 'options.navStorage'), HardDrive, storages.length],
              ['favorites', t(locale, 'options.navFavorites'), Star, favorites.length],
              ['preferences', t(locale, 'options.navPreferences'), SettingsIcon, null],
              ['sites', t(locale, 'options.navSites'), Globe, null],
            ] as const
          ).map(([key, label, Icon, count]) => {
            const active = section === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => switchSection(key)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${
                  active
                    ? 'bg-[#e3eee8] text-[#176249]'
                    : 'text-[#4d5e56] hover:bg-[#f2f7f4] hover:text-[#17251f]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </span>
                {count !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                      active ? 'bg-[#176249] text-white' : 'bg-[#edf3ef] text-[#4d5e56]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 space-y-2 border-t border-[#e6eee9] pt-4 text-xs">
          <a
            href={getDocLink('docs', locale)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg px-2.5 py-2 font-semibold text-[#176249] hover:bg-[#e3eee8]/60"
          >
            <span>📖 {t(locale, 'settings.helpDocs')}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href={getDocLink('home', locale)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[#4d5e56] hover:bg-[#f2f7f4] hover:text-[#17251f]"
          >
            <span>{t(locale, 'settings.helpWebsite')}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 overflow-y-auto px-8 py-8">
        <div className="mx-auto max-w-4xl space-y-6">
          {section === 'storage' && (
            <StorageSection
              locale={locale}
              storages={storages}
              showWelcome={showWelcome}
              onDismissWelcome={() => setShowWelcome(false)}
              onHydrate={hydrate}
              onNotify={notify}
              onOpenDirPicker={setDirPickerCtx}
              onEditLocalSubdir={setLocalSubdirEditing}
              onOpenStorageHome={openStorageHome}
              onOpenNasModal={setNasModalState}
              onOpenCloudAuthModal={openCloudAuthModal}
            />
          )}

          {section === 'favorites' && (
            <FavoritesSection
              locale={locale}
              storages={storages}
              favorites={favorites}
              onHydrate={hydrate}
              onOpenFavModal={(editing) => setFavModalState({ open: true, editing })}
            />
          )}

          {section === 'preferences' && (
            <PreferencesSection
              locale={locale}
              browserResolvedLabel={browserResolvedLabel}
              settings={settings}
              storages={storages}
              defaultStorage={defaultStorage}
              commandKeys={commandKeys}
              onLanguageChange={handleLanguageChange}
              onUpdateSettings={handleUpdateSettings}
              onHydrate={hydrate}
              onNotify={notify}
              onJumpToSites={() => switchSection('sites')}
            />
          )}

          {section === 'sites' && (
            <SitesSection
              locale={locale}
              settings={settings}
              onHydrate={hydrate}
              onNotify={notify}
              onToggleHostBlacklist={async (host, blocked) => {
                await toggleHostBlacklist(host, blocked);
                await hydrate();
              }}
              onToggleDisabledPage={async (pageKey, disabled) => {
                await toggleDisabledPage(pageKey, disabled);
                await hydrate();
              }}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      {nasModalState && (
        <NasConfigModal
          preset={nasModalState.preset}
          editingStorage={nasModalState.editing}
          locale={locale}
          onClose={() => setNasModalState(null)}
          onBrowseDir={(params) => setDirPickerCtx(params)}
          onSave={async (data) => {
            const wasEditing = Boolean(nasModalState.editing);
            const savedProfile: StorageProfile = {
              id: data.id,
              name: data.name,
              kind: 'webdav',
              brand: data.brand,
              defaultDir: data.defaultDir,
              isDefault: data.setAsDefault,
              readOnly: false,
              status: 'ready',
              webdav: {
                baseUrl: data.baseUrl,
                username: data.username,
                password: data.password,
              },
            };
            await upsertStorage(savedProfile, data.setAsDefault);
            setNasModalState(null);
            await hydrate();
            notify(t(locale, data.setAsDefault ? 'nas.savedDefault' : 'nas.saved'));

            // Guide newly connected NAS users out of virtual root "/" to prevent HTTP 405 on first upload
            const normDir = (data.defaultDir || '/').replace(/\/+$/, '');
            if (!wasEditing && !normDir) {
              setDirPickerCtx({
                title: t(locale, 'dirPicker.pickDefaultTitle', { name: data.name }),
                storageId: savedProfile.id,
                initialDir: '/',
                onSelect: async (chosen) => {
                  await upsertStorage(
                    { ...savedProfile, defaultDir: chosen, readOnly: false },
                    savedProfile.isDefault,
                  );
                  await hydrate();
                  notify(t(locale, 'storage.dirUpdated', { dir: chosen }));
                },
              });
            }
          }}
        />
      )}

      {dirPickerCtx && (
        <DirPickerModal
          ctx={dirPickerCtx}
          locale={locale}
          onClose={() => setDirPickerCtx(null)}
          onNotify={notify}
        />
      )}

      {cloudAuthBrand && (
        <CloudAuthModal
          brand={cloudAuthBrand}
          isReauth={Boolean(cloudReauthStorageId)}
          setAsDefault={cloudSetAsDefault}
          authorizing={cloudAuthorizing}
          error={cloudAuthError}
          locale={locale}
          onSetAsDefaultChange={setCloudSetAsDefault}
          onStartAuth={handleStartCloudAuth}
          onClose={() => {
            setCloudAuthBrand(null);
            setCloudReauthStorageId(null);
          }}
        />
      )}

      {favModalState.open && (
        <FavoriteFolderModal
          storages={storages}
          editing={favModalState.editing}
          locale={locale}
          onSave={handleSaveFavorite}
          onClose={() => setFavModalState({ open: false, editing: null })}
          onNotify={notify}
        />
      )}

      {localSubdirEditing && (
        <LocalSubdirModal
          initialDir={localSubdirEditing.defaultDir || 'Savu'}
          locale={locale}
          onSave={async (nextDir) => {
            await upsertStorage({ ...localSubdirEditing, defaultDir: nextDir });
            await hydrate();
            notify(t(locale, 'storage.dirUpdated', { dir: nextDir || '/' }));
          }}
          onClose={() => setLocalSubdirEditing(null)}
        />
      )}

      {toast && (
        <div className="fixed right-6 bottom-6 z-50 rounded-xl bg-[#17251f] px-4 py-2.5 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
