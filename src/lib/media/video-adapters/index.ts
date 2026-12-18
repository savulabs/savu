import type { MediaCandidate } from '../../types';
import {
  extractOriginalUrlStem,
  formatMediaFilename,
  type FilenameRuleSettings,
} from '../../filename';
import { tr } from '../../i18n';
import { extractMediaContext } from '../context-extractor';

export interface VideoSiteAdapter {
  id: string;
  name: string;
  /** Whether this adapter is excluded from Chrome Web Store compliant builds */
  fullFlavorOnly?: boolean;
  match(url: URL): boolean;
  /**
   * Extract video candidates from the page.
   * When `targetVideo` is supplied (from Hover Pill on a specific `<video>`),
   * DOM-scanning adapters MUST only inspect `targetVideo` so they never grab
   * an unrelated slide's `<video>` on feed sites like Douyin.
   */
  extract(
    doc: Document,
    url: URL,
    targetVideo?: HTMLVideoElement,
    namingSettings?: Partial<FilenameRuleSettings>,
  ): MediaCandidate[];
}

/**
 * Starter adapter for Xiaohongshu (小红书) direct video stream extraction.
 * M2 will enrich with MAIN-world __INITIAL_STATE__ bridge for watermark-free streams.
 */
const xiaohongshuAdapter: VideoSiteAdapter = {
  id: 'xiaohongshu',
  name: '小红书',
  match: (u) => /(^|\.)xiaohongshu\.com$/i.test(u.hostname),
  extract(doc, url, targetVideo, namingSettings) {
    const results: MediaCandidate[] = [];
    const videos = targetVideo ? [targetVideo] : Array.from(doc.querySelectorAll<HTMLVideoElement>('video'));
    videos.forEach((v) => {
      const src = v.currentSrc || v.src;
      if (src && /^https?:\/\//i.test(src)) {
        const ctx = extractMediaContext(doc, url.href, v);
        const origStem = extractOriginalUrlStem(src);
        const resLabel = v.videoHeight ? `${v.videoHeight}P` : undefined;
        results.push({
          id: `xhs:${src}`,
          kind: 'video',
          url: src,
          previewUrl: v.poster || undefined,
          filename: formatMediaFilename(
            {
              url: src,
              kind: 'video',
              ext: 'mp4',
              titleHint: ctx.title,
              authorHint: ctx.author,
              pageUrl: url.href,
              pageTitle: doc.title,
              originalNameHint: origStem,
              resolution: resLabel,
              titleIsPageFallback: ctx.titleIsPageFallback,
            },
            namingSettings,
          ),
          titleHint: ctx.title,
          authorHint: ctx.author,
          originalNameHint: origStem || undefined,
          format: 'MP4',
          width: v.videoWidth || undefined,
          height: v.videoHeight || undefined,
          durationSec: Number.isFinite(v.duration) ? Math.round(v.duration) : undefined,
          adapterId: 'xiaohongshu',
          qualityLabel: '小红书 MP4 直链',
        });
      }
    });
    return results;
  },
};

/**
 * Starter adapter for Douyin (抖音) direct video stream extraction.
 */
const douyinAdapter: VideoSiteAdapter = {
  id: 'douyin',
  name: '抖音',
  match: (u) => /(^|\.)douyin\.com$/i.test(u.hostname),
  extract(doc, url, targetVideo, namingSettings) {
    const results: MediaCandidate[] = [];
    const videos = targetVideo ? [targetVideo] : Array.from(doc.querySelectorAll<HTMLVideoElement>('video'));
    videos.forEach((v) => {
      const src = v.currentSrc || v.src || v.querySelector('source')?.src;
      if (src && /^https?:\/\//i.test(src)) {
        const ctx = extractMediaContext(doc, url.href, v);
        const origStem = extractOriginalUrlStem(src);
        const resLabel = v.videoHeight ? `${v.videoHeight}P` : undefined;
        results.push({
          id: `douyin:${src}`,
          kind: 'video',
          url: src,
          previewUrl: v.poster || undefined,
          filename: formatMediaFilename(
            {
              url: src,
              kind: 'video',
              ext: 'mp4',
              titleHint: ctx.title,
              authorHint: ctx.author,
              pageUrl: url.href,
              pageTitle: doc.title,
              originalNameHint: origStem,
              resolution: resLabel,
              titleIsPageFallback: ctx.titleIsPageFallback,
            },
            namingSettings,
          ),
          titleHint: ctx.title,
          authorHint: ctx.author,
          originalNameHint: origStem || undefined,
          format: 'MP4',
          width: v.videoWidth || undefined,
          height: v.videoHeight || undefined,
          durationSec: Number.isFinite(v.duration) ? Math.round(v.duration) : undefined,
          adapterId: 'douyin',
          qualityLabel: '抖音 MP4 直链',
        });
      }
    });
    return results;
  },
};

function normalizeCoverUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('http://')) return trimmed.replace(/^http:\/\//i, 'https://');
  if (trimmed.startsWith('https://')) return trimmed;
  return undefined;
}

function extractBilibiliCover(doc: Document): string | undefined {
  const og =
    doc.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content ||
    doc.querySelector<HTMLMetaElement>('meta[itemprop="image"]')?.content;
  const normOg = normalizeCoverUrl(og);
  if (normOg) return normOg;

  const scripts = Array.from(doc.querySelectorAll('script'));
  for (const s of scripts) {
    const txt = s.textContent || '';
    if (!txt.includes('__INITIAL_STATE__')) continue;
    const m = txt.match(/"pic"\s*:\s*"((?:https?:)?\\\/\\\/[^"]+)"/i);
    if (m?.[1]) {
      const cleaned = m[1].replace(/\\\//g, '/');
      const norm = normalizeCoverUrl(cleaned);
      if (norm) return norm;
    }
  }
  return undefined;
}

/**
 * Starter adapter for Bilibili (B站) DASH playback detection.
 */
const bilibiliAdapter: VideoSiteAdapter = {
  id: 'bilibili',
  name: '哔哩哔哩',
  match: (u) => /(^|\.)bilibili\.com$/i.test(u.hostname) && u.pathname.startsWith('/video/'),
  extract(doc, url, _targetVideo, namingSettings) {
    const results: MediaCandidate[] = [];
    const ctx = extractMediaContext(doc, url.href);
    const coverUrl = extractBilibiliCover(doc);
    const scripts = Array.from(doc.querySelectorAll('script'));
    for (const s of scripts) {
      const txt = s.textContent || '';
      const marker = 'window.__playinfo__=';
      const idx = txt.indexOf(marker);
      if (idx === -1) continue;
      try {
        const jsonStr = txt.slice(idx + marker.length).trim().replace(/;$/, '');
        const info = JSON.parse(jsonStr);
        const dash = info?.data?.dash;
        const videos = (dash?.video ?? []) as Array<{
          id: number;
          codecid?: number;
          codecs?: string;
          width?: number;
          height?: number;
          baseUrl?: string;
          base_url?: string;
          backupUrl?: string[];
          backup_url?: string[];
        }>;
        const audios = (dash?.audio ?? []) as Array<{
          id: number;
          baseUrl?: string;
          base_url?: string;
          backupUrl?: string[];
          backup_url?: string[];
        }>;

        /** Prefer official UPOS mirrors over PCDN / MCDN nodes which are prone to strict IP/403 blocks */
        const rankBiliUrls = (item?: {
          baseUrl?: string;
          base_url?: string;
          backupUrl?: string[];
          backup_url?: string[];
        }): string[] => {
          if (!item) return [];
          const raw = [
            item.baseUrl,
            item.base_url,
            ...(item.backupUrl ?? []),
            ...(item.backup_url ?? []),
          ].filter((u): u is string => Boolean(u && /^https?:\/\//i.test(u)));
          const unique = Array.from(new Set(raw));
          const score = (u: string) => {
            if (/upos-/i.test(u) && /bilivideo\.(com|cn|net)/i.test(u)) return 3;
            if (/bilivideo\.(com|cn|net)/i.test(u) && !/mcdn\./i.test(u)) return 2;
            if (/akamaized\.net/i.test(u)) return 1;
            return 0; // mcdn / szbdyd / pcdn last
          };
          return unique.sort((a, b) => score(b) - score(a));
        };

        const bestAudio = audios[0];
        const audioUrls = rankBiliUrls(bestAudio);
        const audioUrl = audioUrls[0];
        const audioFallbackUrls = audioUrls.slice(1);

        // Prefer universally playable H.264 (codecid === 7 / avc1), then highest height
        const sortedVideos = [...videos].sort((a, b) => {
          const aAvc = a.codecid === 7 || (a.codecs || '').startsWith('avc') ? 1 : 0;
          const bAvc = b.codecid === 7 || (b.codecs || '').startsWith('avc') ? 1 : 0;
          if (aAvc !== bAvc) return bAvc - aAvc;
          return (b.height || 0) - (a.height || 0);
        });

        // Deduplicate by resolution height, expose top 3 qualities
        const seenHeights = new Set<number>();
        for (const v of sortedVideos) {
          const vUrls = rankBiliUrls(v);
          const vUrl = vUrls[0];
          const h = v.height || 0;
          if (!vUrl || seenHeights.has(h)) continue;
          seenHeights.add(h);
          const codecTag = v.codecid === 7 ? 'H.264' : v.codecid === 12 ? 'HEVC' : v.codecid === 13 ? 'AV1' : 'MP4';
          const resLabel = `${h || 1080}P`;
          const baseFilename = formatMediaFilename(
            {
              url: vUrl,
              kind: 'video',
              ext: 'mp4',
              titleHint: ctx.title,
              authorHint: ctx.author,
              pageUrl: url.href,
              pageTitle: doc.title,
              resolution: resLabel,
              titleIsPageFallback: ctx.titleIsPageFallback,
            },
            namingSettings,
          );
          results.push({
            id: `bili:${url.pathname}:${v.id}:${v.codecid ?? 0}`,
            kind: 'video',
            url: vUrl,
            fallbackUrls: vUrls.slice(1),
            previewUrl: coverUrl,
            audioUrl,
            audioFallbackUrls,
            filename: baseFilename,
            titleHint: ctx.title,
            authorHint: ctx.author,
            format: 'DASH',
            width: v.width,
            height: v.height,
            adapterId: 'bilibili',
            qualityLabel: tr('rt.labelLosslessMux', { label: `${resLabel} ${codecTag}` }),
            requiresMux: true,
          });
          if (results.length >= 3) break;
        }
        if (results.length > 0) break;
      } catch {
        // Ignore parse failure on SPA navigation
      }
    }
    return results;
  },
};

const ALL_ADAPTERS: VideoSiteAdapter[] = [
  xiaohongshuAdapter,
  douyinAdapter,
  bilibiliAdapter,
];

export function getActiveVideoAdapters(): VideoSiteAdapter[] {
  const flavor = typeof __SAVU_FLAVOR__ !== 'undefined' ? __SAVU_FLAVOR__ : 'full';
  return ALL_ADAPTERS.filter((a) => flavor === 'full' || !a.fullFlavorOnly);
}

export function extractAdapterVideos(
  doc: Document,
  pageUrl: string,
  targetVideo?: HTMLVideoElement,
  namingSettings?: Partial<FilenameRuleSettings>,
): MediaCandidate[] {
  let parsed: URL;
  try {
    parsed = new URL(pageUrl);
  } catch {
    return [];
  }
  const active = getActiveVideoAdapters();
  const out: MediaCandidate[] = [];
  for (const adapter of active) {
    if (adapter.match(parsed)) {
      out.push(...adapter.extract(doc, parsed, targetVideo, namingSettings));
    }
  }
  return out;
}
