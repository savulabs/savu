import type {
  AutoSubdirRule,
  FilenameRule,
  ImageConvertMode,
  MediaKind,
  SavuSettings,
} from './types';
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
    .replace(/^[._\s]+|[.\s]+$/g, (m) => (m.startsWith('.') ? '' : m.trim()))
    .trim();
  const sliced = Array.from(cleaned).slice(0, 140).join('').trim();
  return sliced || fallback;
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

const VALID_IMAGE_FORMATS = new Set(['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'svg', 'bmp', 'ico']);
const VALID_VIDEO_FORMATS = new Set(['mp4', 'webm', 'mov', 'm4v', 'mkv', 'flv', 'm3u8', 'm4s', 'ts']);
const VALID_AUDIO_FORMATS = new Set(['mp3', 'm4a', 'wav', 'ogg', 'opus', 'flac', 'aac']);

function isValidExtForKind(ext: string, kind: MediaKind): boolean {
  if (kind === 'image') return VALID_IMAGE_FORMATS.has(ext);
  if (kind === 'video') return VALID_VIDEO_FORMATS.has(ext);
  if (kind === 'audio') return VALID_AUDIO_FORMATS.has(ext);
  return ext === 'html';
}

export function inferFormatFromUrl(url: string, kind: MediaKind): string {
  if (kind === 'html') return 'html';
  try {
    const parsed = new URL(url);
    const pathname = parsed.pathname.toLowerCase();

    // 1. Standard extension at end of pathname (before any CDN ! / ~ / @ style suffix)
    const strippedPath = pathname.replace(/[!~@][^/]*$/, '');
    const match = strippedPath.match(/\.([a-z0-9]{2,5})$/);
    if (match) {
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      if (isValidExtForKind(ext, kind)) return ext;
      if (kind === 'video' && ext === 'm3u8') return 'm3u8';
      return ext;
    }

    // 2. Query param format (e.g. X/Twitter ?format=jpg&name=large)
    const qFmt = (parsed.searchParams.get('format') || parsed.searchParams.get('f') || '')
      .toLowerCase()
      .trim();
    if (qFmt) {
      const norm = qFmt === 'jpeg' ? 'jpg' : qFmt;
      if (isValidExtForKind(norm, kind)) return norm;
    }

    // 3. CDN style suffix format hint (e.g. Xiaohongshu !nd_dft_wlteh_webp_3 or ~tplv-...:330.jpeg)
    const styleSuffix = pathname.match(/[!~@][^/]*$/);
    if (styleSuffix) {
      const styleExt = styleSuffix[0].match(/(?:[._-])(webp|avif|png|jpe?g|gif)(?:[._-]\d+)?$/i);
      if (styleExt) {
        const norm = styleExt[1].toLowerCase() === 'jpeg' ? 'jpg' : styleExt[1].toLowerCase();
        if (isValidExtForKind(norm, kind)) return norm;
      }
    }
  } catch {
    // ignore
  }
  if (kind === 'image') return 'png';
  if (kind === 'video') return 'mp4';
  return 'mp3';
}

const SHORT_SITE_HOST_RULES: Array<[RegExp, string]> = [
  [/(?:^|\.)(?:xiaohongshu\.com|xhscdn\.com)$/i, 'xiaohongshu'],
  [/(?:^|\.)(?:douyin\.com|douyinvod\.com|iesdouyin\.com)$/i, 'douyin'],
  [/(?:^|\.)(?:bilibili\.com|bilivideo\.(?:com|cn)|hdslb\.com)$/i, 'bilibili'],
  [/(?:^|\.)(?:x\.com|twitter\.com|twimg\.com)$/i, 'x'],
  [/(?:^|\.)(?:weibo\.(?:com|cn)|sinaimg\.cn)$/i, 'weibo'],
  [/(?:^|\.)(?:zhihu\.com|zhimg\.com)$/i, 'zhihu'],
  [/(?:^|\.)(?:weixin\.qq\.com|qpic\.cn)$/i, 'weixin'],
  [/(?:^|\.)(?:pinterest\.com|pinimg\.com)$/i, 'pinterest'],
  [/(?:^|\.)(?:instagram\.com|cdninstagram\.com)$/i, 'instagram'],
  [/(?:^|\.)(?:youtube\.com|youtu\.be|ytimg\.com)$/i, 'youtube'],
  [/(?:^|\.)(?:tiktok\.com|tiktokcdn\.com)$/i, 'tiktok'],
  [/(?:^|\.)(?:pixiv\.net|pximg\.net)$/i, 'pixiv'],
  [/(?:^|\.)(?:dribbble\.com|cdn\.dribbble\.com)$/i, 'dribbble'],
  [/(?:^|\.)(?:behance\.net|mir-s3-cdn-cf\.behance\.net)$/i, 'behance'],
  [/(?:^|\.)(?:unsplash\.com)$/i, 'unsplash'],
  [/(?:^|\.)(?:reddit\.com|redd\.it)$/i, 'reddit'],
  [/(?:^|\.)(?:huaban\.com)$/i, 'huaban'],
  [/(?:^|\.)(?:github\.com|githubusercontent\.com)$/i, 'github'],
];

export function extractShortSiteName(hostOrUrl?: string): string {
  if (!hostOrUrl) return 'web';
  let host = hostOrUrl.trim().toLowerCase();
  try {
    if (host.includes('://')) {
      host = new URL(host).hostname.toLowerCase();
    }
  } catch {
    // keep raw host
  }
  host = host.replace(/:\d+$/, '');
  if (!host) return 'web';

  for (const [re, label] of SHORT_SITE_HOST_RULES) {
    if (re.test(host)) return label;
  }

  const noWww = host.replace(/^(?:www|m|mobile|web)\./i, '');
  const parts = noWww.split('.').filter(Boolean);
  if (parts.length <= 1) return sanitizeFilename(noWww || 'web', 'web');
  const last = parts[parts.length - 1];
  const secondLast = parts[parts.length - 2];
  if (last.length === 2 && /^(?:co|com|net|org|gov|edu)$/.test(secondLast) && parts.length >= 3) {
    return sanitizeFilename(parts[parts.length - 3], 'web');
  }
  return sanitizeFilename(parts[parts.length - 2] || parts[0], 'web');
}

const GENERIC_MEDIA_STEM_RE =
  /^(?:media[-_]?(?:video|audio)[a-z0-9_-]*|video[-_]?(?:only|track|play)?\d*|audio[-_]?(?:only|track)?\d*|stream\d*|index|master|playlist|play|manifest|default|download|file|clip\d*|chunk\d*|seg(?:ment)?\d*|v\d+|image\d*|img[-_]?\d*|photo[-_]?\d*|pic[-_]?\d*|picture\d*|poster|cover|thumb(?:nail)?|untitled|blob|raw|media\d*|o[a-z0-9]{16,}|[a-f0-9]{16,}(?:[_-][a-z0-9]{1,8})?)$/i;

const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}(?:[_-][a-z0-9]{1,8})?$/i;
const PURE_DIGITS_RE = /^\d{4,}$/;
const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;

const SITE_TITLE_SUFFIX_RE =
  /(?:_哔哩哔哩_bilibili|\s*[-_|·–—]\s*(?:抖音|小红书(?:\s*[-–—]\s*[^-|·]+)?|哔哩哔哩|bilibili|知乎|微博|花瓣网?|YouTube|TikTok|Instagram|Pinterest|Pixiv|Dribbble|Behance|Reddit|Unsplash|X|Twitter)|\s+(?:on\s+X|\/\s*X))$/i;

const GENERIC_SITE_TITLES = new Set([
  '小红书',
  '小红书 - 你的生活兴趣社区',
  '小红书 - 你的生活指南',
  '小红书 - 标记我的生活',
  '小红书 - 发现你的生活',
  'rednote',
  '抖音',
  '抖音-记录美好生活',
  '抖音 - 记录美好生活',
  '抖音精选',
  '抖音网页版',
  'tiktok',
  'tiktok - make your day',
  '哔哩哔哩',
  '哔哩哔哩 (゜-゜)つロ 干杯~-bilibili',
  'bilibili',
  '首页 / x',
  'home / x',
  'explore / x',
  'x',
  'twitter',
  '首页',
  'home',
  'explore',
  '发现',
  '推荐',
  '微博',
  '微博 – 随时随地发现新鲜事',
  '微博-随时随地发现新鲜事',
  '知乎',
  '知乎 - 有问题，就会有答案',
  'pinterest',
  'instagram',
  'instagram reels',
  'youtube',
  'reddit',
  'pixiv',
  'dribbble',
  'behance',
  'unsplash',
  '花瓣',
  '花瓣网',
  'google',
  '百度一下，你就知道',
]);

export function isGenericSiteTitle(raw?: string): boolean {
  if (!raw) return true;
  const normalized = raw
    .replace(/^\s*(?:\(\d+\)|\[\d+\])\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  if (!normalized || normalized.length < 2) return true;
  if (GENERIC_SITE_TITLES.has(normalized)) return true;
  if (/^小红书\s*[-–—·|]\s*(?:你的生活|标记我的生活|发现)/.test(normalized)) return true;
  if (/^抖音\s*[-–—·|]\s*记录美好生活/.test(normalized)) return true;
  return false;
}

export function stripHashtagsFromTitle(text: string): string {
  if (!text || !text.includes('#')) return text;
  // Remove Xiaohongshu `#topic[话题]#` and standard `#hashtag` tokens
  const stripped = text
    .replace(/#[^#\s]+?\[话题\]#/g, ' ')
    .replace(/(?:^|\s)#[^\s#]+/g, ' ')
    .replace(/#[^\s#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[\s|·\-–—/]+$/g, '')
    .trim();

  // If the entire caption consisted only of hashtags, keep tag words without `#` / `[话题]#`
  if (Array.from(stripped).length < 2) {
    return text
      .replace(/\[话题\]#/g, ' ')
      .replace(/#/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return stripped;
}

const WALLPAPER_ALT_PREFIX_RE = /^(?:General|Sketchy|NSFW)\s+\d{3,5}\s*[x×]\s*\d{3,5}\s+/i;

export function truncateTitleCleanly(text: string, maxLen: number): string {
  const chars = Array.from(text);
  if (chars.length <= maxLen) return text.trim();

  let slice = chars.slice(0, maxLen).join('');
  // Avoid cutting an ASCII/Latin word right down the middle (e.g. "sunrise" -> "sunr")
  if (/[A-Za-z0-9]/.test(chars[maxLen - 1]) && /[A-Za-z0-9]/.test(chars[maxLen])) {
    const lastBreak = slice.search(/[\s,·|_\-–—/][^\s,·|_\-–—/]*$/);
    if (lastBreak >= Math.floor(maxLen * 0.5)) {
      slice = slice.slice(0, lastBreak);
    }
  }
  return slice.replace(/[\s,·|_\-–—/]+$/g, '').trim();
}

export function cleanMediaTitleHint(
  raw?: string,
  opts?: { stripHashtags?: boolean; maxLength?: number },
): string {
  if (!raw) return '';
  let s = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/^\s*(?:\(\d+\)|\[\d+\])\s*/, '')
    .replace(WALLPAPER_ALT_PREFIX_RE, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s || isGenericSiteTitle(s)) return '';

  // Strip trailing site suffixes (up to 2 passes for stacked suffixes)
  for (let i = 0; i < 2; i++) {
    const next = s.replace(SITE_TITLE_SUFFIX_RE, '').trim();
    if (next === s) break;
    s = next;
  }
  if (!s || isGenericSiteTitle(s)) return '';

  if (opts?.stripHashtags !== false) {
    s = stripHashtagsFromTitle(s);
  }
  s = s.replace(/\s+/g, ' ').replace(/^[\s|·\-–—/]+|[\s|·\-–—/]+$/g, '').trim();
  if (!s || isGenericSiteTitle(s)) return '';

  const maxLen = opts?.maxLength ?? 52;
  return truncateTitleCleanly(s, maxLen);
}

export function cleanAuthorHint(raw?: string): string {
  if (!raw) return '';
  const cleaned = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/^[@\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length < 1) return '';
  return Array.from(cleaned).slice(0, 24).join('').trim();
}

export function stripCdnStyleSuffix(name: string): string {
  return name.replace(/[!~@][^/]*$/, '');
}

export function extractOriginalUrlStem(url: string): string {
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    if (!last || last.includes('=')) return '';
    const decoded = decodeURIComponent(last);
    const noStyle = stripCdnStyleSuffix(decoded);
    const stem = noStyle.replace(/\.[a-z0-9]{2,5}$/i, '').trim();
    return stem;
  } catch {
    return '';
  }
}

export function isGenericMediaFilename(filename?: string): boolean {
  if (!filename) return true;
  const noStyle = stripCdnStyleSuffix(filename.trim());
  const stem = noStyle.replace(/\.[a-z0-9]{2,5}$/i, '').trim();
  if (!stem || stem.length < 3) return true;
  if (GENERIC_MEDIA_STEM_RE.test(stem)) return true;
  if (UUID_RE.test(stem)) return true;
  if (PURE_DIGITS_RE.test(stem)) return true;

  // CJK characters in the filename are almost always human-meaningful
  if (CJK_RE.test(stem)) return false;

  // Detect opaque CDN IDs (e.g. XHS `1040g00831abc123def456`, X `GabcDefXcAA1234`, ByteDance `v0200fg10000...`)
  const core = stem.replace(/[_-]\d{1,5}$/, '');
  if (!/[\s_-]/.test(core)) {
    const digits = (core.match(/\d/g) || []).length;
    const uppers = (core.match(/[A-Z]/g) || []).length;
    const lowers = (core.match(/[a-z]/g) || []).length;
    // Long single alphanumeric token with many digits (e.g. snowflake / CDN hash)
    if (core.length >= 12 && digits >= 4 && /^[a-z0-9]+$/i.test(core)) return true;
    // Mixed-case + digits high-entropy token (e.g. Twitter/X base62 image ID `GabcDefXcAA1234`)
    if (core.length >= 10 && digits >= 2 && uppers >= 2 && lowers >= 2 && /^[a-z0-9]+$/i.test(core)) {
      return true;
    }
    // Very long uninterrupted alphanumeric string (>= 24 chars, no separators)
    if (core.length >= 24 && /^[a-z0-9]+$/i.test(core)) return true;
  }

  return false;
}

export interface MediaFilenameContext {
  url?: string;
  kind: MediaKind;
  ext?: string;
  titleHint?: string;
  authorHint?: string;
  pageUrl?: string;
  pageTitle?: string;
  originalNameHint?: string;
  resolution?: string;
  /** True when titleHint came from page-level document.title rather than element-specific caption/alt */
  titleIsPageFallback?: boolean;
  batchIndex?: number;
  now?: Date;
}

export type FilenameRuleSettings = Pick<
  SavuSettings,
  'filenameRule' | 'customFilenameTemplate' | 'stripFilenameHashtags'
>;

export const DEFAULT_CUSTOM_FILENAME_TEMPLATE = '{date}_{author}_{title}';

export const FILENAME_TEMPLATE_TOKENS = [
  '{title}',
  '{author}',
  '{site}',
  '{date}',
  '{time}',
  '{res}',
  '{original}',
  '{index}',
] as const;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatStampParts(now: Date): { date: string; time: string } {
  return {
    date: `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`,
    time: `${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`,
  };
}

function collapseTemplateSeparators(raw: string): string {
  return raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/_{2,}/g, '_')
    .replace(/-{2,}/g, '-')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*[_-]\s*[_-]\s*/g, '_')
    .replace(/^[\s_-]+|[\s_-]+$/g, '')
    .trim();
}

export function formatMediaFilename(
  ctx: MediaFilenameContext,
  settings?: Partial<FilenameRuleSettings>,
): string {
  const rule: FilenameRule = settings?.filenameRule ?? 'smart_title';
  const stripHashtags = settings?.stripFilenameHashtags ?? true;
  const now = ctx.now ?? new Date();
  const { date, time } = formatStampParts(now);

  const ext = (
    ctx.ext ||
    (ctx.url ? inferFormatFromUrl(ctx.url, ctx.kind) : ctx.kind === 'video' ? 'mp4' : ctx.kind === 'audio' ? 'mp3' : ctx.kind === 'html' ? 'html' : 'png')
  )
    .replace(/^\./, '')
    .toLowerCase();

  const site = extractShortSiteName(ctx.pageUrl || ctx.url);
  const rawOriginal = (
    ctx.originalNameHint ||
    (ctx.url ? extractOriginalUrlStem(ctx.url) : '')
  ).trim();
  const hasMeaningfulOriginal = Boolean(rawOriginal && !isGenericMediaFilename(rawOriginal));

  const cleanSpecificTitle = cleanMediaTitleHint(ctx.titleHint, { stripHashtags });
  const cleanPageTitle = cleanMediaTitleHint(ctx.pageTitle, { stripHashtags });
  const author = cleanAuthorHint(ctx.authorHint);
  const res = (ctx.resolution || '').trim();
  const indexStr =
    typeof ctx.batchIndex === 'number' && ctx.batchIndex > 0 ? pad2(ctx.batchIndex) : '';

  // Compute the best human-readable semantic title for `{title}`
  let semanticTitle = '';
  if (ctx.kind === 'image' && ctx.titleIsPageFallback && hasMeaningfulOriginal) {
    // For images without their own alt/figcaption, prefer a genuinely readable URL filename (e.g. `banner_4k`) over repeating the page title
    semanticTitle = rawOriginal;
  } else if (cleanSpecificTitle) {
    semanticTitle = cleanSpecificTitle;
  } else if (hasMeaningfulOriginal) {
    semanticTitle = rawOriginal;
  } else if (cleanPageTitle) {
    semanticTitle = cleanPageTitle;
  } else if (author) {
    semanticTitle = `${author}_${date}_${time}`;
  } else {
    semanticTitle = `${site}_${date}_${time}`;
  }

  let stem = '';

  if (rule === 'original') {
    if (rawOriginal) {
      stem = rawOriginal;
    } else {
      stem = semanticTitle;
    }
    if (indexStr) stem = `${stem}_${indexStr}`;
  } else if (rule === 'smart_title') {
    stem = semanticTitle;
    if (indexStr) stem = `${stem}_${indexStr}`;
  } else {
    let template = '{title}';
    if (rule === 'date_title') template = '{date}_{title}';
    else if (rule === 'site_title') template = '{site}_{title}';
    else if (rule === 'date_author_title') template = '{date}_{author}_{title}';
    else if (rule === 'custom') {
      template = (settings?.customFilenameTemplate || DEFAULT_CUSTOM_FILENAME_TEMPLATE).trim() || '{title}';
    }

    const titleTokenValue =
      cleanSpecificTitle ||
      (hasMeaningfulOriginal ? rawOriginal : '') ||
      cleanPageTitle ||
      `${site}_${time}`;

    const hasIndexPlaceholder = /\{index\}/i.test(template);
    const rendered = template
      .replace(/\{title\}/gi, titleTokenValue)
      .replace(/\{author\}/gi, author)
      .replace(/\{site\}/gi, site)
      .replace(/\{date\}/gi, date)
      .replace(/\{time\}/gi, time)
      .replace(/\{res\}/gi, res)
      .replace(/\{original\}/gi, rawOriginal || titleTokenValue)
      .replace(/\{index\}/gi, indexStr);

    stem = collapseTemplateSeparators(rendered);
    if (!stem) stem = semanticTitle;
    if (indexStr && !hasIndexPlaceholder) {
      stem = `${stem}_${indexStr}`;
    }
  }

  const safeStem = sanitizeFilename(stem, `${site}_${date}_${time}`);
  return `${safeStem}.${ext}`;
}

export function inferFilenameFromUrl(
  url: string,
  kind: MediaKind,
  titleHint?: string,
  opts?: {
    pageUrl?: string;
    authorHint?: string;
    titleIsPageFallback?: boolean;
    settings?: Partial<FilenameRuleSettings>;
  },
): string {
  const ext = inferFormatFromUrl(url, kind);
  const rawOriginal = extractOriginalUrlStem(url);
  const stripHashtags = opts?.settings?.stripFilenameHashtags ?? true;
  const cleanedTitle = cleanMediaTitleHint(titleHint, { stripHashtags });

  // When explicit settings/rule are provided (or non-default rule), run full formatter
  if (opts?.settings?.filenameRule && opts.settings.filenameRule !== 'smart_title') {
    return formatMediaFilename(
      {
        url,
        kind,
        ext,
        titleHint,
        authorHint: opts.authorHint,
        pageUrl: opts.pageUrl,
        originalNameHint: rawOriginal,
        titleIsPageFallback: opts.titleIsPageFallback,
      },
      opts.settings,
    );
  }

  const hasMeaningfulOriginal = Boolean(rawOriginal && !isGenericMediaFilename(rawOriginal));
  if (kind === 'image') {
    // For images: use specific alt/caption title first; if title is only page fallback and URL name is readable, keep readable URL name; always beat random CDN hashes with title
    if (cleanedTitle && !opts?.titleIsPageFallback) {
      return `${sanitizeFilename(cleanedTitle)}.${ext}`;
    }
    if (hasMeaningfulOriginal) {
      return `${sanitizeFilename(rawOriginal)}.${ext}`;
    }
    if (cleanedTitle) {
      return `${sanitizeFilename(cleanedTitle)}.${ext}`;
    }
  } else {
    // For video/audio/html: prefer cleaned semantic title over CDN track names
    if (cleanedTitle) {
      return `${sanitizeFilename(cleanedTitle)}.${ext}`;
    }
    if (hasMeaningfulOriginal) {
      return `${sanitizeFilename(rawOriginal)}.${ext}`;
    }
  }

  const site = extractShortSiteName(opts?.pageUrl || url);
  const { date, time } = formatStampParts(new Date());
  return `${sanitizeFilename(`${site}_${date}_${time}`)}.${ext}`;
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
