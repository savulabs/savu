import type { StorageProfile } from '../types';
import { baiduProvider } from './baidu';
import { dropboxProvider } from './dropbox';
import { googleDriveProvider } from './googledrive';
import { onedriveProvider } from './onedrive';
import type { CloudAuthMessageType, CloudProvider, SupportedCloudBrand } from './types';

export type {
  CloudAuthMessageType,
  CloudConnectParams,
  CloudProvider,
  CloudProviderLocaleKeys,
  CloudProviderTheme,
  CloudReadResult,
  CloudUploadResult,
  SupportedCloudBrand,
} from './types';

/**
 * Single registry for all live browser-side Cloud Drive providers.
 * Adding a new cloud drive only requires implementing `CloudProvider` and registering it here.
 */
export const CLOUD_PROVIDERS: Record<SupportedCloudBrand, CloudProvider> = {
  onedrive: onedriveProvider,
  dropbox: dropboxProvider,
  googledrive: googleDriveProvider,
  baidu: baiduProvider,
};

export const SUPPORTED_CLOUD_BRANDS = Object.keys(CLOUD_PROVIDERS) as SupportedCloudBrand[];

const AUTH_MSG_TO_BRAND: Record<CloudAuthMessageType, SupportedCloudBrand> = {
  SAVU_ONEDRIVE_AUTH: 'onedrive',
  SAVU_DROPBOX_AUTH: 'dropbox',
  SAVU_GOOGLEDRIVE_AUTH: 'googledrive',
  SAVU_BAIDU_AUTH: 'baidu',
};

export function isSupportedCloudBrand(brand: string | undefined): brand is SupportedCloudBrand {
  return Boolean(brand && brand in CLOUD_PROVIDERS);
}

export function getCloudProvider(brand: string | undefined): CloudProvider | undefined {
  return isSupportedCloudBrand(brand) ? CLOUD_PROVIDERS[brand] : undefined;
}

export function getCloudProviderByAuthMessage(type: string): CloudProvider | undefined {
  const brand = AUTH_MSG_TO_BRAND[type as CloudAuthMessageType];
  return brand ? CLOUD_PROVIDERS[brand] : undefined;
}

export function isSupportedCloudProfile(
  profile: StorageProfile | undefined,
): profile is StorageProfile & { kind: 'cloud'; brand: SupportedCloudBrand } {
  return Boolean(profile && profile.kind === 'cloud' && isSupportedCloudBrand(profile.brand));
}

export function isRemoteStorageProfile(profile: StorageProfile | undefined): boolean {
  return Boolean(profile && (profile.kind === 'webdav' || isSupportedCloudProfile(profile)));
}

export function getAllCloudExcludedDomains(): string[] {
  const domains = new Set<string>();
  for (const provider of Object.values(CLOUD_PROVIDERS)) {
    for (const d of provider.excludedDnrDomains) {
      domains.add(d);
    }
  }
  return Array.from(domains);
}
