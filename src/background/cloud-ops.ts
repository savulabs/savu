import {
  getCloudProvider,
  isSupportedCloudProfile,
  type SupportedCloudBrand,
} from '../lib/cloud/registry';
import type { StorageProfile } from '../lib/types';

export { isSupportedCloudProfile, type SupportedCloudBrand };

export function getCloudBrandLabel(brand: SupportedCloudBrand): string {
  return getCloudProvider(brand)?.displayName ?? brand;
}

export async function ensureValidCloudToken(
  profile: StorageProfile & { brand: SupportedCloudBrand },
): Promise<string> {
  return getCloudProvider(profile.brand)!.ensureValidToken(profile);
}

export async function uploadToCloudProfile(
  profile: StorageProfile & { brand: SupportedCloudBrand },
  dir: string,
  filename: string,
  data: Blob | ArrayBuffer | Uint8Array,
  contentType: string,
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
) {
  return getCloudProvider(profile.brand)!.upload(
    profile,
    dir,
    filename,
    data,
    contentType,
    onProgress,
    signal,
  );
}

export async function listCloudDir(
  profile: StorageProfile & { brand: SupportedCloudBrand },
  dir: string,
) {
  return getCloudProvider(profile.brand)!.listDir(profile, dir);
}

export async function ensureCloudDir(
  profile: StorageProfile & { brand: SupportedCloudBrand },
  dir: string,
) {
  return getCloudProvider(profile.brand)!.ensureDir(profile, dir);
}

export async function readCloudFile(
  profile: StorageProfile & { brand: SupportedCloudBrand },
  remotePath: string,
) {
  return getCloudProvider(profile.brand)!.readFile(profile, remotePath);
}
