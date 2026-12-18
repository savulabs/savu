import type { AutoSubdirRule, ImageConvertMode, MediaKind } from './types';
import { tr } from './i18n';

const INVALID_CHARS = /[<>:"/\\|?*\u0000-\u001f]/g;

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'spm',
  'spm_id_from',
  'fbclid',
  'gclid',
  'ref',
]);

export function sanitizeFilename(name: string, fallback = 'savu_file'): string {
  const cleaned = name
    .replace(INVALID_CHARS, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
  return cleaned || fallback;
}

export function normalizeMediaUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    u.hash = '';
    for (const key of Array.from(u.searchParams.keys())) {
      if (TRACKING_PARAMS.has(key.toLowerCase())) {
        u.searchParams.delete(key);
      }
    }
    return u.toString();
  } catch {
    return rawUrl.trim();
  }
}

export function applyAutoSubdir(
  baseDir: string,
  rule: AutoSubdirRule,
  sourceHost: string,
  kind: 'local' | 'webdav' | 'cloud',
): string {
  const cleanBase = baseDir.replace(/\/+$/, '');
  if (rule === 'none') return cleanBase;

  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const safeHost = sanitizeFilename(sourceHost || 'web', 'web');

  let extra = '';
  if (rule === 'host') extra = safeHost;
  else if (rule === 'ym') extra = ym;
  else if (rule === 'ym_host') extra = `${ym}/${safeHost}`;

  if (!extra) return cleanBase;
  if (kind === 'local') {
    const trimmed = cleanBase.replace(/^\/+/, '');
    return trimmed ? `${trimmed}/${extra}` : extra;
  }
  const rooted = cleanBase.startsWith('/') ? cleanBase : `/${cleanBase}`;
  return `${rooted === '/' ? '' : rooted}/${extra}`;
}

export function inferFormatFromUrl(url: string, kind: MediaKind): string {
  if (kind === 'html') return 'html';
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const match = pathname.match(/\.([a-z0-9]{2,5})$/);
    if (match) {
      const ext = match[1];
      if (ext === 'jpeg') return 'jpg';
      return ext;
    }
  } catch {
    // ignore
  }
  if (kind === 'image') return 'png';
  if (kind === 'video') return 'mp4';
  return 'mp3';
}

const GENERIC_MEDIA_STEM_RE =
  /^(?:media[-_]?(?:video|audio)[a-z0-9_-]*|video[-_]?(?:only|track)?\d*|audio[-_]?(?:only|track)?\d*|stream\d*|index|master|playlist|play|manifest|default|download|file|clip|chunk\d*|seg(?:ment)?\d*|v\d+|o[a-z0-9]{16,}|[a-f0-9]{20,})$/i;

const SITE_TITLE_SUFFIX_RE =
  /(?:_哔哩哔哩_bilibili|\s*[-_|·]\s*(?:抖音|小红书|哔哩哔哩|bilibili|YouTube|X|Twitter))$/i;

export function cleanMediaTitleHint(raw?: string): string {
  if (!raw) return '';
  return raw.replace(SITE_TITLE_SUFFIX_RE, '').replace(/\s+/g, ' ').trim();
}

export function isGenericMediaFilename(filename?: string): boolean {
  if (!filename) return true;
  const stem = filename.replace(/\.[a-z0-9]{2,5}$/i, '').trim();
  if (!stem || stem.length < 3) return true;
  return GENERIC_MEDIA_STEM_RE.test(stem);
}

export function inferFilenameFromUrl(url: string, kind: MediaKind, titleHint?: string): string {
  const ext = inferFormatFromUrl(url, kind);
  const cleanedTitle = cleanMediaTitleHint(titleHint);
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && last.length >= 3 && !last.includes('=')) {
      const decoded = decodeURIComponent(last);
      const hasExt = /\.[a-z0-9]{2,5}$/i.test(decoded);
      const candidate = sanitizeFilename(hasExt ? decoded : `${decoded}.${ext}`);
      if (!cleanedTitle || !isGenericMediaFilename(candidate)) {
        return candidate;
      }
    }
  } catch {
    // ignore
  }
  const stem = sanitizeFilename(cleanedTitle || `savu_${kind}_${Date.now()}`);
  return `${stem}.${ext}`;
}

export function applyConvertExtension(
  filename: string,
  format: string,
  convertMode: ImageConvertMode,
): string {
  const lowerFmt = format.toLowerCase();
  if (convertMode === 'original') return filename;
  if (lowerFmt === 'gif') return filename;
  if (lowerFmt !== 'webp' && lowerFmt !== 'avif') return filename;
  const targetExt = convertMode === 'png' ? 'png' : 'jpg';
  if (/\.(webp|avif)$/i.test(filename)) {
    return filename.replace(/\.(webp|avif)$/i, `.${targetExt}`);
  }
  return `${filename}.${targetExt}`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return tr('rt.unknownSize');
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function formatDateKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const IGNORED_REMOTE_NAMES = new Set([
  '.ds_store',
  'thumbs.db',
  'desktop.ini',
  '#recycle',
  '@eadir',
  '.trashes',
  '.spotlight-v100',
  '.fseventsd',
  '.temporaryitems',
  '$recycle.bin',
  'system volume information',
]);

/** Hide OS / NAS internal metadata & recycle bin entries from user-facing remote browsers */
export function isIgnoredRemoteEntry(name: string): boolean {
  const trimmed = (name || '').trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  if (IGNORED_REMOTE_NAMES.has(lower)) return true;
  if (trimmed.startsWith('._')) return true;
  return false;
}

/** Check whether a remote file entry is a browser-renderable image suitable for thumbnail preview */
export function isPreviewableImageFile(name: string, contentType?: string): boolean {
  if (contentType && /^image\/(png|jpeg|jpg|webp|gif|avif|bmp|svg\+xml)$/i.test(contentType)) {
    return true;
  }
  return /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i.test(name || '');
}
