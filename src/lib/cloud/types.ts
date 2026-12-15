import type { MessageKey } from '../i18n';
import type { StorageProfile, WebDavEntry } from '../types';

export type SupportedCloudBrand = 'onedrive' | 'dropbox' | 'googledrive' | 'baidu';

export type CloudAuthMessageType =
  | 'SAVU_ONEDRIVE_AUTH'
  | 'SAVU_DROPBOX_AUTH'
  | 'SAVU_GOOGLEDRIVE_AUTH'
  | 'SAVU_BAIDU_AUTH';

export interface CloudUploadResult {
  actualFilename: string;
  remotePath: string;
}

export interface CloudReadResult {
  blob: Blob;
  contentType: string;
}

export interface CloudProviderTheme {
  bannerBorder: string;
  bannerBg: string;
  bannerText: string;
  btnBg: string;
  btnHover: string;
  badgeCls: string;
}

export interface CloudProviderLocaleKeys {
  title: MessageKey;
  reauthTitle: MessageKey;
  desc: MessageKey;
  btnConnect: MessageKey;
  btnWait: MessageKey;
  dirSet: MessageKey;
  fail: MessageKey;
  viewDocKey: MessageKey;
}

export interface CloudConnectParams {
  clientId?: string;
  storageId?: string;
  setAsDefault?: boolean;
  existingList: StorageProfile[];
}

export interface CloudProvider {
  readonly brand: SupportedCloudBrand;
  readonly displayName: string;
  readonly docSlug: string;
  readonly defaultDir: string;
  readonly authMessageType: CloudAuthMessageType;
  readonly excludedDnrDomains: readonly string[];
  readonly theme: CloudProviderTheme;
  readonly localeKeys: CloudProviderLocaleKeys;

  getHomeUrl(profile: StorageProfile): string;
  getAccountHint(profile: StorageProfile): string | undefined;

  connectAndBuildProfile(
    params: CloudConnectParams,
  ): Promise<{ profile: StorageProfile; makeDefault: boolean }>;

  ensureValidToken(profile: StorageProfile): Promise<string>;
  listDir(profile: StorageProfile, dir: string): Promise<WebDavEntry[]>;
  ensureDir(profile: StorageProfile, dir: string): Promise<void>;
  upload(
    profile: StorageProfile,
    dir: string,
    filename: string,
    data: Blob | ArrayBuffer | Uint8Array,
    contentType: string,
    onProgress?: (loaded: number, total: number) => void,
    signal?: AbortSignal,
  ): Promise<CloudUploadResult>;
  uploadWithToken(
    accessToken: string,
    dir: string,
    filename: string,
    data: Blob | ArrayBuffer | Uint8Array,
    contentType: string,
    onProgress?: (loaded: number, total: number) => void,
    signal?: AbortSignal,
  ): Promise<CloudUploadResult>;
  readFile(profile: StorageProfile, remotePath: string): Promise<CloudReadResult>;
}
