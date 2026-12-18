import type {
  FavoriteFolder,
  SaveRecord,
  SavuSettings,
  StorageProfile,
} from '../types';

export const STORAGE_KEYS = {
  STORAGES: 'savu_storages',
  FAVORITES: 'savu_favorites',
  RECORDS: 'savu_records',
  SETTINGS: 'savu_settings',
} as const;

const MAX_RECORDS = 800;

export const DEFAULT_LOCAL_STORAGE: StorageProfile = {
  id: 'local-downloads',
  name: '本地电脑',
  kind: 'local',
  brand: 'local',
  defaultDir: 'Savu',
  isDefault: true,
  status: 'ready',
};

export const DEFAULT_SETTINGS: SavuSettings = {
  language: 'auto',
  hoverEnabled: true,
  hoverMinWidth: 120,
  hoverMinHeight: 120,
  dragEnabled: true,
  uploadHoverEnabled: true,
  floatingShotEnabled: false,
  videoConfirmBeforeSave: false,
  hlsDownloadSubtitles: true,
  imageConvertMode: 'original',
  autoSubdirRule: 'none',
  filenameRule: 'smart_title',
  customFilenameTemplate: '{date}_{author}_{title}',
  stripFilenameHashtags: true,
  localBatchZipEnabled: false,
  localBatchZipThreshold: 4,
  blacklist: [],
  disabledPages: [],
  uploadInterceptHosts: [],
  uploadInterceptPages: [],
  uploadPromptDismissedHosts: [],
  uploadPromptStats: {},
};

export async function getStorages(): Promise<StorageProfile[]> {
  const res = await chrome.storage.local.get(STORAGE_KEYS.STORAGES);
  const list = res[STORAGE_KEYS.STORAGES] as StorageProfile[] | undefined;
  if (!list || list.length === 0) {
    await chrome.storage.local.set({ [STORAGE_KEYS.STORAGES]: [DEFAULT_LOCAL_STORAGE] });
    return [DEFAULT_LOCAL_STORAGE];
  }
  return list.map((s) => ({
    ...s,
    brand: s.brand || (s.kind === 'local' ? 'local' : 'custom'),
  }));
}

export async function saveStorages(storages: StorageProfile[]): Promise<void> {
  let hasDefault = false;
  const normalized = storages.map((s) => {
    if (s.isDefault && !hasDefault && !s.readOnly) {
      hasDefault = true;
      return s;
    }
    return { ...s, isDefault: false };
  });
  if (!hasDefault && normalized.length > 0) {
    const firstWritable = normalized.find((s) => !s.readOnly) ?? normalized[0];
    firstWritable.isDefault = true;
  }
  await chrome.storage.local.set({ [STORAGE_KEYS.STORAGES]: normalized });
}

export async function setDefaultStorage(storageId: string): Promise<StorageProfile[]> {
  const list = await getStorages();
  const target = list.find((s) => s.id === storageId);
  if (!target) return list;
  const updated = list.map((s) => ({
    ...s,
    isDefault: s.id === storageId,
    readOnly: s.id === storageId ? false : s.readOnly,
  }));
  await saveStorages(updated);
  return updated;
}

export async function upsertStorage(
  profile: StorageProfile,
  makeDefault = false,
): Promise<StorageProfile[]> {
  const list = await getStorages();
  const idx = list.findIndex((s) => s.id === profile.id);
  const next = [...list];
  if (idx >= 0) {
    next[idx] = { ...profile, isDefault: makeDefault ? true : profile.isDefault };
  } else {
    next.push({ ...profile, isDefault: makeDefault });
  }
  if (makeDefault) {
    for (let i = 0; i < next.length; i++) {
      next[i] = { ...next[i], isDefault: next[i].id === profile.id };
    }
  }
  await saveStorages(next);
  return getStorages();
}

export async function removeStorage(storageId: string): Promise<StorageProfile[]> {
  if (storageId === DEFAULT_LOCAL_STORAGE.id) return getStorages();
  const list = await getStorages();
  const next = list.filter((s) => s.id !== storageId);
  await saveStorages(next);
  return getStorages();
}

export async function getDefaultStorage(): Promise<StorageProfile> {
  const list = await getStorages();
  return list.find((s) => s.isDefault) ?? list[0] ?? DEFAULT_LOCAL_STORAGE;
}

export async function getFavorites(): Promise<FavoriteFolder[]> {
  const res = await chrome.storage.local.get(STORAGE_KEYS.FAVORITES);
  return (res[STORAGE_KEYS.FAVORITES] as FavoriteFolder[] | undefined) ?? [];
}

export async function saveFavorites(favorites: FavoriteFolder[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.FAVORITES]: favorites });
}

export async function getSettings(): Promise<SavuSettings> {
  const res = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  return {
    ...DEFAULT_SETTINGS,
    ...((res[STORAGE_KEYS.SETTINGS] as Partial<SavuSettings> | undefined) ?? {}),
  };
}

export async function updateSettings(patch: Partial<SavuSettings>): Promise<SavuSettings> {
  const current = await getSettings();
  const next: SavuSettings = { ...current, ...patch };
  await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: next });
  return next;
}

export async function toggleHostBlacklist(host: string, forceBlocked?: boolean): Promise<SavuSettings> {
  const normalizedHost = host.trim().toLowerCase();
  const settings = await getSettings();
  const exists = settings.blacklist.includes(normalizedHost);
  const shouldBlock = forceBlocked ?? !exists;
  const nextList = shouldBlock
    ? Array.from(new Set([...settings.blacklist, normalizedHost]))
    : settings.blacklist.filter((h) => h !== normalizedHost);
  return updateSettings({ blacklist: nextList });
}

export async function toggleDisabledPage(pageKey: string, forceDisabled?: boolean): Promise<SavuSettings> {
  const normalized = pageKey.trim();
  const settings = await getSettings();
  const exists = settings.disabledPages.includes(normalized);
  const shouldDisable = forceDisabled ?? !exists;
  const nextList = shouldDisable
    ? Array.from(new Set([...settings.disabledPages, normalized]))
    : settings.disabledPages.filter((p) => p !== normalized);
  return updateSettings({ disabledPages: nextList });
}

export async function toggleUploadInterceptHost(
  host: string,
  forceEnabled?: boolean,
): Promise<{ settings: SavuSettings; enabled: boolean }> {
  const normalizedHost = host.trim().toLowerCase();
  const settings = await getSettings();
  const exists = settings.uploadInterceptHosts.includes(normalizedHost);
  const shouldEnable = forceEnabled ?? !exists;
  const nextList = shouldEnable
    ? Array.from(new Set([...settings.uploadInterceptHosts, normalizedHost]))
    : settings.uploadInterceptHosts.filter((h) => h !== normalizedHost);
  const updated = await updateSettings({ uploadInterceptHosts: nextList });
  return { settings: updated, enabled: shouldEnable };
}

export async function toggleUploadInterceptPage(
  pageKey: string,
  forceEnabled?: boolean,
): Promise<{ settings: SavuSettings; enabled: boolean }> {
  const normalized = pageKey.trim();
  const settings = await getSettings();
  const exists = settings.uploadInterceptPages.includes(normalized);
  const shouldEnable = forceEnabled ?? !exists;
  const nextList = shouldEnable
    ? Array.from(new Set([...settings.uploadInterceptPages, normalized]))
    : settings.uploadInterceptPages.filter((p) => p !== normalized);
  const updated = await updateSettings({ uploadInterceptPages: nextList });
  return { settings: updated, enabled: shouldEnable };
}

export async function getRecords(): Promise<SaveRecord[]> {
  const res = await chrome.storage.local.get(STORAGE_KEYS.RECORDS);
  return (res[STORAGE_KEYS.RECORDS] as SaveRecord[] | undefined) ?? [];
}

export async function upsertRecord(record: SaveRecord): Promise<void> {
  const list = await getRecords();
  const idx = list.findIndex((r) => r.id === record.id);
  const next = [...list];
  if (idx >= 0) {
    next[idx] = record;
  } else {
    next.unshift(record);
  }
  if (next.length > MAX_RECORDS) {
    next.length = MAX_RECORDS;
  }
  await chrome.storage.local.set({ [STORAGE_KEYS.RECORDS]: next });
}

export async function clearFinishedRecords(): Promise<SaveRecord[]> {
  const list = await getRecords();
  const kept = list.filter((r) => r.status === 'queued' || r.status === 'processing');
  await chrome.storage.local.set({ [STORAGE_KEYS.RECORDS]: kept });
  return kept;
}

const CLOUD_HOME_URLS: Record<string, string> = {
  onedrive: 'https://onedrive.live.com/',
  dropbox: 'https://www.dropbox.com/home',
  googledrive: 'https://drive.google.com/drive/my-drive',
  baidu: 'https://pan.baidu.com/disk/main#/index?category=all&path=%2Fapps%2FSavu',
  '115': 'https://115.com/',
};

/**
 * Resolves the web homepage URL for a storage profile:
 * - Cloud drives jump to their official personal web home (Baidu Netdisk jumps directly to `/apps/Savu/...`).
 * - NAS / WebDAV strips the WebDAV port and subpath from the configured URL.
 * - Local computer returns null (handled via chrome.downloads.showDefaultFolder).
 */
export function getStorageHomeUrl(storage: StorageProfile | undefined): string | null {
  if (!storage) return null;
  if (storage.kind === 'webdav' && storage.webdav?.baseUrl) {
    try {
      const parsed = new URL(storage.webdav.baseUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return `${parsed.protocol}//${parsed.hostname}/`;
      }
    } catch {
      return null;
    }
  }
  if (storage.kind === 'cloud') {
    if (storage.brand === 'baidu') {
      const clean = (storage.defaultDir || '').trim().replace(/\\/g, '/');
      const stripped =
        clean.toLowerCase() === '/apps/savu'
          ? ''
          : clean.toLowerCase().startsWith('/apps/savu/')
            ? clean.slice('/apps/savu'.length)
            : clean;
      const segs = stripped
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean);
      const fullPath = segs.length ? `/apps/Savu/${segs.join('/')}` : '/apps/Savu';
      return `https://pan.baidu.com/disk/main#/index?category=all&path=${encodeURIComponent(fullPath)}`;
    }
    return CLOUD_HOME_URLS[storage.brand] ?? null;
  }
  return null;
}
