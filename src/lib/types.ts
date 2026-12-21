export type StoreFlavor = 'chrome-store' | 'full';

declare global {
  const __SAVU_FLAVOR__: StoreFlavor;
}

export type MediaKind = 'image' | 'video' | 'audio' | 'html';

export type ImageConvertMode = 'original' | 'png' | 'jpeg';

export type AutoSubdirRule = 'none' | 'host' | 'ym' | 'ym_host';

export type FilenameRule =
  | 'smart_title'
  | 'date_title'
  | 'site_title'
  | 'date_author_title'
  | 'original'
  | 'custom';

export type NasBrand = 'ugreen' | 'fnos' | 'synology' | 'zspace' | 'custom';

export type CloudBrand =
  | 'onedrive'
  | 'googledrive'
  | 'dropbox'
  | 'baidu'
  | '115';

export type StorageBrand = 'local' | NasBrand | CloudBrand;

export interface NasBrandPreset {
  brand: NasBrand;
  name: string;
  defaultHttpPort: number;
  defaultHttpsPort: number;
  guide: string;
  defaultRoot: string;
}

export const NAS_BRAND_PRESETS: NasBrandPreset[] = [
  {
    brand: 'ugreen',
    name: '绿联 UGOS Pro',
    defaultHttpPort: 5005,
    defaultHttpsPort: 5006,
    guide: '控制面板 → 文件服务 → WebDAV（支持 HTTP 5005 或 HTTPS 5006）',
    defaultRoot: '/',
  },
  {
    brand: 'fnos',
    name: '飞牛 fnOS',
    defaultHttpPort: 5005,
    defaultHttpsPort: 5006,
    guide: '系统设置 → 文件共享协议 → WebDAV',
    defaultRoot: '/',
  },
  {
    brand: 'synology',
    name: '群晖 DSM',
    defaultHttpPort: 5005,
    defaultHttpsPort: 5006,
    guide: '套件中心安装并启用 WebDAV Server，并为账号授予目标共享目录权限',
    defaultRoot: '/',
  },
  {
    brand: 'zspace',
    name: '极空间 ZSpace',
    defaultHttpPort: 5005,
    defaultHttpsPort: 5006,
    guide: '系统设置 → 文件及共享服务 → WebDAV',
    defaultRoot: '/',
  },
  {
    brand: 'custom',
    name: '通用 WebDAV / Nextcloud',
    defaultHttpPort: 80,
    defaultHttpsPort: 443,
    guide: '支持任意兼容 RFC 4918 的 HTTP / HTTPS WebDAV 服务',
    defaultRoot: '/',
  },
];

export interface CloudBrandPreset {
  brand: CloudBrand;
  name: string;
  subtitle: string;
}

export const CLOUD_BRAND_PRESETS: CloudBrandPreset[] = [
  { brand: 'onedrive', name: 'OneDrive', subtitle: 'Official Microsoft OAuth' },
  { brand: 'dropbox', name: 'Dropbox', subtitle: 'Official Dropbox OAuth' },
  { brand: 'googledrive', name: 'Google Drive', subtitle: 'Official Google OAuth' },
  { brand: 'baidu', name: 'Baidu Netdisk', subtitle: 'Official Baidu OAuth' },
  { brand: '115', name: '115 Drive', subtitle: 'Coming soon' },
];

export interface OneDriveAuthConfig {
  clientId: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  accountEmail?: string;
  accountName?: string;
}

export interface DropboxAuthConfig {
  clientId: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  accountEmail?: string;
  accountName?: string;
}

export interface GoogleDriveAuthConfig {
  authMode: 'chrome_identity' | 'web_oauth';
  clientId: string;
  accessToken: string;
  expiresAt: number;
  accountEmail?: string;
  accountName?: string;
}

export interface BaiduAuthConfig {
  clientId: string;
  accessToken: string;
  expiresAt: number;
  accountId?: string;
  accountName?: string;
}

export interface StorageProfile {
  id: string;
  name: string;
  kind: 'local' | 'webdav' | 'cloud';
  brand: StorageBrand;
  defaultDir: string;
  isDefault: boolean;
  readOnly?: boolean;
  status: 'ready' | 'offline' | 'auth_expired';
  lastError?: string;
  webdav?: {
    baseUrl: string;
    username: string;
    password: string;
  };
  onedrive?: OneDriveAuthConfig;
  dropbox?: DropboxAuthConfig;
  googledrive?: GoogleDriveAuthConfig;
  baidu?: BaiduAuthConfig;
}

export interface FavoriteFolder {
  id: string;
  label: string;
  storageId: string;
  dir: string;
}

export interface MediaCandidate {
  id: string;
  kind: Exclude<MediaKind, 'html'>;
  url: string;
  fallbackUrls?: string[];
  previewUrl?: string;
  filename: string;
  format: string;
  width?: number;
  height?: number;
  durationSec?: number;
  sizeBytes?: number;
  isSmallOrDecorative?: boolean;
  adapterId?: string;
  qualityLabel?: string;
  requiresMux?: boolean;
  audioUrl?: string;
  audioFallbackUrls?: string[];
  unsupportedReason?: string;
  /** Timestamp (ms) when this stream was last actively detected/buffered */
  lastActiveAt?: number;
  /** Semantic title extracted from the DOM/note context for smart naming */
  titleHint?: string;
  /** Semantic author/creator name extracted from DOM context */
  authorHint?: string;
  /** Decoded original URL basename stem before templating */
  originalNameHint?: string;
  /** True when user explicitly typed a custom filename in a confirmation modal */
  customFilename?: boolean;
}

export type SaveProgressStage =
  | 'downloading'
  | 'muxing'
  | 'uploading'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface SaveProgressInfo {
  recordId: string;
  filename: string;
  stage: SaveProgressStage;
  stageLabel: string;
  percent: number;
  loadedBytes?: number;
  totalBytes?: number;
  updatedAt: number;
}

export type SaveEntryPoint = 'hover' | 'drag' | 'batch' | 'quick_modal' | 'context_menu' | 'screenshot';

export type SaveTaskStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface SaveTarget {
  storageId: string;
  storageName: string;
  storageKind: StorageProfile['kind'];
  storageBrand: StorageBrand;
  dir: string;
  favoriteLabel?: string;
  saveAsDialog?: boolean;
  /** When true (e.g. dropping onto a specific folder in FolderTree), write directly into dir without appending autoSubdirRule */
  skipAutoSubdir?: boolean;
}

export interface SaveRecord {
  id: string;
  batchId?: string;
  entryPoint: SaveEntryPoint;
  status: SaveTaskStatus;
  kind: MediaKind;
  sourceUrl: string;
  normalizedSourceUrl?: string;
  sourcePageUrl: string;
  sourceHost: string;
  sourcePageTitle: string;
  originalFilename: string;
  actualFilename: string;
  target: SaveTarget;
  actualPath?: string;
  downloadId?: number;
  sizeBytes?: number;
  format: string;
  thumbnailDataUrl?: string;
  errorMessage?: string;
  createdAt: number;
  finishedAt?: number;
}

export type ResolvedLocale = 'zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko' | 'de';
export type LanguagePreference = 'auto' | ResolvedLocale;

export interface SavuSettings {
  language: LanguagePreference;
  hoverEnabled: boolean;
  hoverMinWidth: number;
  hoverMinHeight: number;
  dragEnabled: boolean;
  uploadHoverEnabled: boolean;
  /** Show subtle bottom-right floating screenshot button on webpages */
  floatingShotEnabled?: boolean;
  /** Always open video preview & rename confirmation modal before saving hovered videos */
  videoConfirmBeforeSave?: boolean;
  /** When an M3U8 master playlist includes separate subtitle tracks, co-download them into a dedicated subfolder */
  hlsDownloadSubtitles?: boolean;
  imageConvertMode: ImageConvertMode;
  autoSubdirRule: AutoSubdirRule;
  /** File naming rule preset or custom template */
  filenameRule?: FilenameRule;
  /** Custom filename template supporting {title}, {author}, {site}, {date}, {time}, {res}, {original}, {index} */
  customFilenameTemplate?: string;
  /** Automatically strip social-media #hashtags from extracted titles (default true) */
  stripFilenameHashtags?: boolean;
  localBatchZipEnabled: boolean;
  localBatchZipThreshold: number;
  /** Disabled domain hostnames */
  blacklist: string[];
  /** Disabled exact page URLs (origin + pathname) */
  disabledPages: string[];
  /** Opt-in domain hostnames where file upload clicks are intercepted */
  uploadInterceptHosts: string[];
  /** Opt-in exact page URLs (origin + pathname) where file upload clicks are intercepted */
  uploadInterceptPages: string[];
  /** Domain hostnames where the passive upload-intercept suggestion card was permanently dismissed */
  uploadPromptDismissedHosts?: string[];
  /** Per-domain passive upload-intercept prompt impression counter & cooldown timestamp */
  uploadPromptStats?: Record<string, { count: number; lastShownAt: number }>;
}

export interface WebDavEntry {
  name: string;
  path: string;
  isDir: boolean;
  size?: number;
  lastModified?: string;
  contentType?: string;
}

export interface SaveMediaPayload {
  candidate: MediaCandidate;
  target: SaveTarget;
  entryPoint: SaveEntryPoint;
  pageUrl: string;
  pageTitle: string;
  convertMode?: ImageConvertMode;
  batchId?: string;
  batchIndex?: number;
}

export interface SaveScreenshotPayload {
  dataUrl: string;
  filename: string;
  pageUrl: string;
  pageTitle: string;
  target?: SaveTarget;
  entryPoint: SaveEntryPoint;
  width?: number;
  height?: number;
}

export type ScreenshotMode = 'region' | 'visible' | 'fullpage';

export interface SaveHtmlPayload {
  htmlContent: string;
  filename: string;
  pageUrl: string;
  pageTitle: string;
  target?: SaveTarget;
  entryPoint: SaveEntryPoint;
}

export type RuntimeMessage =
  | { type: 'SAVU_GET_STATE' }
  | { type: 'SAVU_SAVE_MEDIA'; payload: SaveMediaPayload }
  | { type: 'SAVU_SAVE_SCREENSHOT'; payload: SaveScreenshotPayload }
  | { type: 'SAVU_CAPTURE_SCREENSHOT'; payload: { mode: ScreenshotMode; tabId?: number; target?: SaveTarget } }
  | { type: 'SAVU_SAVE_HTML'; payload: SaveHtmlPayload }
  | {
      type: 'SAVU_SAVE_BATCH';
      payload: {
        items: MediaCandidate[];
        target: SaveTarget;
        pageUrl: string;
        pageTitle: string;
        convertMode?: ImageConvertMode;
        entryPoint?: SaveEntryPoint;
      };
    }
  | { type: 'SAVU_PREPARE_CLIPBOARD_PNG'; payload: { url: string } }
  | { type: 'SAVU_TOGGLE_BLACKLIST'; payload: { host: string; blocked?: boolean } }
  | { type: 'SAVU_DISABLE_PAGE'; payload: { pageKey: string; disabled?: boolean } }
  | { type: 'SAVU_TOGGLE_UPLOAD_INTERCEPT_HOST'; payload: { host: string; enabled?: boolean } }
  | { type: 'SAVU_TOGGLE_UPLOAD_INTERCEPT_PAGE'; payload: { pageKey: string; enabled?: boolean } }
  | { type: 'SAVU_ENSURE_UPLOAD_INTERCEPT_HOOK' }
  | { type: 'SAVU_NOTIFY_TOAST'; payload: { message: string } }
  | { type: 'SAVU_UPDATE_SETTINGS'; payload: Partial<SavuSettings> }
  | { type: 'SAVU_WEBDAV_TEST'; payload: { baseUrl: string; username: string; password: string; dir: string } }
  | { type: 'SAVU_WEBDAV_LIST'; payload: { storageId?: string; baseUrl?: string; username?: string; password?: string; dir: string } }
  | { type: 'SAVU_WEBDAV_MKDIR'; payload: { storageId?: string; baseUrl?: string; username?: string; password?: string; dir: string } }
  | { type: 'SAVU_WEBDAV_READ_FILE'; payload: { storageId: string; path: string } }
  | { type: 'SAVU_READ_RECORD_FILE'; payload: { recordId: string } }
  | { type: 'SAVU_ONEDRIVE_AUTH'; payload?: { clientId?: string; storageId?: string; setAsDefault?: boolean } }
  | { type: 'SAVU_DROPBOX_AUTH'; payload?: { clientId?: string; storageId?: string; setAsDefault?: boolean } }
  | { type: 'SAVU_GOOGLEDRIVE_AUTH'; payload?: { clientId?: string; storageId?: string; setAsDefault?: boolean } }
  | { type: 'SAVU_BAIDU_AUTH'; payload?: { clientId?: string; storageId?: string; setAsDefault?: boolean } }
  | { type: 'SAVU_GET_ACTIVE_PROGRESS' }
  | { type: 'SAVU_CANCEL_TASK'; payload: { recordId: string } }
  | { type: 'SAVU_PROGRESS_UPDATE'; payload: SaveProgressInfo }
  | { type: 'SAVU_OPEN_RECORD_LOCATION'; payload: { recordId: string } }
  | { type: 'SAVU_OPEN_QUICK_COLLECT' }
  | { type: 'SAVU_CAPTURE_HTML_SNAPSHOT' }
  | { type: 'SAVU_GET_SNIFFED_MEDIA'; payload: { tabId: number; pageTitle?: string } }
  | { type: 'SAVU_GET_SNIFFED_MEDIA_FOR_SELF'; payload?: { pageTitle?: string } }
  | { type: 'SAVU_PROBE_HLS_META'; payload: { urls: string[]; pageUrl?: string } }
  | { type: 'SAVU_REPORT_TAB_MEDIA_COUNT'; payload: { domCount: number; domMediaUrls?: string[] } }
  | { type: 'SAVU_SYNC_TAB_BADGE_COUNT'; payload: { tabId: number; count: number } }
  | { type: 'SAVU_ENSURE_CONTENT_SCRIPT'; payload: { tabId: number } }
  | { type: 'SAVU_SCAN_PAGE'; payload?: { includeSmall?: boolean } }
  | { type: 'SAVU_LOAD_MORE_START' }
  | {
      type: 'SAVU_DRAG_CANDIDATE_START';
      payload: { candidate: MediaCandidate; pageUrl: string; pageTitle: string };
    }
  | { type: 'SAVU_GET_DRAG_CANDIDATE' }
  | {
      type: 'SAVU_UPLOAD_DROPPED_FILE';
      payload: {
        storageId: string;
        dir: string;
        filename: string;
        mime: string;
        base64: string;
      };
    }
  | {
      type: 'SAVU_SIDEBAR_DRAG_START';
      payload: {
        storageId: string;
        storageName: string;
        path: string;
        name: string;
        mime?: string;
      };
    }
  | { type: 'SAVU_SIDEBAR_DRAG_END' }
  | { type: 'SAVU_CONSUME_SIDEBAR_DRAG' }
  | { type: 'SAVU_LOAD_MORE_STOP' }
  | { type: 'SAVU_DELIVER_FILES_TO_PAGE'; payload: { files: Array<{ name: string; mime: string; base64: string }> } };
