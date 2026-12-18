import type { MediaCandidate } from '../types';
import {
  extractOriginalUrlStem,
  formatMediaFilename,
  inferFormatFromUrl,
  normalizeMediaUrl,
  type FilenameRuleSettings,
} from '../filename';
import { tr } from '../i18n';
import { isStorePolicyRestrictedMediaUrl } from '../store-policy';
import { extractMediaContext } from './context-extractor';
import { extractAdapterVideos } from './video-adapters';

export interface ScanOptions {
  minWidth: number;
  minHeight: number;
  includeSmall?: boolean;
  namingSettings?: Partial<FilenameRuleSettings>;
}

export function isHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  return url.startsWith('http://') || url.startsWith('https://');
}

function normalizeHttpUrl(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const t = raw.trim();
  if (t.startsWith('//')) return `https:${t}`;
  if (t.startsWith('http://') || t.startsWith('https://')) return t;
  return undefined;
}

/** Try to snapshot a compact JPEG thumbnail from a playing/loaded <video> frame */
export function captureVideoFrameDataUrl(video: HTMLVideoElement): string | undefined {
  try {
    if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) return undefined;
    const maxW = 360;
    const scale = Math.min(1, maxW / video.videoWidth);
    const w = Math.max(1, Math.round(video.videoWidth * scale));
    const h = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(video, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', 0.72);
  } catch {
    // Tainted cross-origin canvas
    return undefined;
  }
}

/** Find cover thumbnail for a <video>: poster -> live canvas frame -> sibling cover <img> in player card */
export function findVideoPreviewUrl(video: HTMLVideoElement): string | undefined {
  const poster = normalizeHttpUrl(video.poster);
  if (poster) return poster;

  const frame = captureVideoFrameDataUrl(video);
  if (frame) return frame;

  // Check up to 3 ancestor wrappers for a sibling cover image (common in Douyin/XHS/Bilibili/X feeds)
  const vRect = video.getBoundingClientRect();
  let parent: HTMLElement | null = video.parentElement;
  for (let depth = 0; depth < 3 && parent; depth++) {
    const imgs = parent.querySelectorAll<HTMLImageElement>('img');
    for (const img of imgs) {
      const src = normalizeHttpUrl(img.currentSrc || img.src);
      if (!src) continue;
      const r = img.getBoundingClientRect();
      if (r.width >= 120 && r.height >= 80 && (vRect.width === 0 || r.width <= vRect.width * 1.8)) {
        return src;
      }
    }
    parent = parent.parentElement;
  }
  return undefined;
}

/** Best cover thumbnail for the current page (used to enrich network-sniffed video streams) */
export function getPageVideoPosterUrl(doc: Document): string | undefined {
  // 1. Prefer live frame or poster of the largest playing/visible <video>
  const videos = Array.from(doc.querySelectorAll<HTMLVideoElement>('video'))
    .map((v) => ({ v, r: v.getBoundingClientRect() }))
    .filter(({ r }) => r.width >= 160 && r.height >= 100)
    .sort((a, b) => {
      const aPlaying = !a.v.paused ? 1 : 0;
      const bPlaying = !b.v.paused ? 1 : 0;
      if (aPlaying !== bPlaying) return bPlaying - aPlaying;
      return b.r.width * b.r.height - a.r.width * a.r.height;
    });
  for (const { v } of videos) {
    const preview = findVideoPreviewUrl(v);
    if (preview) return preview;
  }

  // 2. Fallback to OpenGraph / schema page cover image
  const metaCover =
    doc.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content ||
    doc.querySelector<HTMLMetaElement>('meta[name="twitter:image"]')?.content ||
    doc.querySelector<HTMLMetaElement>('meta[itemprop="image"]')?.content;
  return normalizeHttpUrl(metaCover);
}

export interface HoverVideoResolution {
  primary: MediaCandidate;
  candidates: MediaCandidate[];
  /** True when multiple distinct sniffed streams exist and exact 1-to-1 match cannot be guaranteed */
  ambiguous: boolean;
}

/**
 * Resolves candidate video stream(s) for a hovered <video> element, prioritizing:
 * 1) Direct HTTP src / <source> on that exact <video> (deterministic, unambiguous)
 * 2) Site adapter extraction (e.g. Bilibili DASH)
 * 3) Network-sniffed streams ranked by `lastActiveAt` descending (most recently active first)
 */
export function resolveHoverVideoCandidates(
  video: HTMLVideoElement,
  sniffedCandidates: MediaCandidate[] = [],
  namingSettings?: Partial<FilenameRuleSettings>,
): HoverVideoResolution | null {
  if (isStorePolicyRestrictedMediaUrl(location.href)) return null;
  const preview = findVideoPreviewUrl(video) || getPageVideoPosterUrl(document);
  const mediaCtx = extractMediaContext(document, location.href, video);
  const directSrc =
    video.currentSrc ||
    video.src ||
    Array.from(video.querySelectorAll('source'))
      .map((s) => s.src)
      .find((u) => isHttpUrl(u));

  const sniffVideos = sniffedCandidates
    .filter((c) => c.kind === 'video' && !c.unsupportedReason)
    .sort((a, b) => (b.lastActiveAt ?? 0) - (a.lastActiveAt ?? 0));

  if (isHttpUrl(directSrc)) {
    const fmt = inferFormatFromUrl(directSrc, 'video');
    const origStem = extractOriginalUrlStem(directSrc);
    const resLabel = video.videoHeight ? `${video.videoHeight}P` : undefined;
    const primary: MediaCandidate = {
      id: `video:${directSrc}`,
      kind: 'video',
      url: directSrc,
      previewUrl: preview,
      filename: formatMediaFilename(
        {
          url: directSrc,
          kind: 'video',
          ext: fmt,
          titleHint: mediaCtx.title,
          authorHint: mediaCtx.author,
          pageUrl: location.href,
          pageTitle: document.title,
          originalNameHint: origStem,
          resolution: resLabel,
          titleIsPageFallback: mediaCtx.titleIsPageFallback,
        },
        namingSettings,
      ),
      titleHint: mediaCtx.title,
      authorHint: mediaCtx.author,
      originalNameHint: origStem || undefined,
      format: fmt.toUpperCase(),
      width: video.videoWidth || undefined,
      height: video.videoHeight || undefined,
      durationSec: Number.isFinite(video.duration) ? Math.round(video.duration) : undefined,
      qualityLabel: resLabel || tr('rt.labelFullVideo'),
    };
    const seen = new Set<string>([normalizeMediaUrl(directSrc)]);
    const extras: MediaCandidate[] = [];
    for (const s of sniffVideos) {
      const k = normalizeMediaUrl(s.url);
      if (!seen.has(k)) {
        seen.add(k);
        const sOrig = s.originalNameHint || extractOriginalUrlStem(s.url);
        const extMatch = s.filename.match(/\.([a-z0-9]{2,5})$/i);
        const sExt = extMatch ? extMatch[1].toLowerCase() : 'mp4';
        extras.push({
          ...s,
          filename: formatMediaFilename(
            {
              url: s.url,
              kind: 'video',
              ext: sExt,
              titleHint: mediaCtx.title || s.titleHint,
              authorHint: mediaCtx.author || s.authorHint,
              pageUrl: location.href,
              pageTitle: document.title,
              originalNameHint: sOrig,
              resolution: s.height ? `${s.height}P` : undefined,
              titleIsPageFallback: mediaCtx.titleIsPageFallback,
            },
            namingSettings,
          ),
          titleHint: mediaCtx.title || s.titleHint,
          authorHint: mediaCtx.author || s.authorHint,
          originalNameHint: sOrig || undefined,
          previewUrl: s.previewUrl || preview,
        });
      }
      if (extras.length >= 5) break;
    }
    return {
      primary,
      candidates: [primary, ...extras],
      ambiguous: false,
    };
  }

  // MSE / blob: video — try site adapter first (e.g. Bilibili 1080P H.264 DASH).
  // Pass `video` so feed-site DOM adapters never grab an unrelated slide's <video>.
  const adapterVideos = extractAdapterVideos(document, location.href, video, namingSettings);
  if (adapterVideos.length > 0) {
    const enriched = adapterVideos.map((v) => ({
      ...v,
      previewUrl: v.previewUrl || preview,
    }));
    return {
      primary: enriched[0],
      candidates: enriched,
      ambiguous: false,
    };
  }

  // Fallback to network-sniffed streams ranked by recency (lastActiveAt desc)
  if (sniffVideos.length > 0) {
    const singleStream = sniffVideos.length === 1;
    const topStreams = sniffVideos.slice(0, 8).map((s) => {
      const extMatch = s.filename.match(/\.([a-z0-9]{2,5})$/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'mp4';
      const origStem = s.originalNameHint || extractOriginalUrlStem(s.url);
      const height = s.height || (singleStream ? video.videoHeight || undefined : undefined);
      const preferredFilename = formatMediaFilename(
        {
          url: s.url,
          kind: 'video',
          ext,
          titleHint: mediaCtx.title || s.titleHint,
          authorHint: mediaCtx.author || s.authorHint,
          pageUrl: location.href,
          pageTitle: document.title,
          originalNameHint: origStem,
          resolution: height ? `${height}P` : undefined,
          titleIsPageFallback: mediaCtx.titleIsPageFallback,
        },
        namingSettings,
      );
      return {
        ...s,
        filename: preferredFilename,
        titleHint: mediaCtx.title || s.titleHint,
        authorHint: mediaCtx.author || s.authorHint,
        originalNameHint: origStem || undefined,
        // Only attach the hovered <video>'s thumbnail when there is 1 unambiguous stream;
        // on multi-stream feeds (e.g. Douyin preload), avoid stamping the active slide's cover onto other videos.
        previewUrl: singleStream ? s.previewUrl || preview : s.previewUrl,
        // Only inherit DOM <video> resolution when there is 1 unambiguous stream (avoid stamping 1080P onto every stream)
        width: s.width || (singleStream ? video.videoWidth || undefined : undefined),
        height,
        durationSec:
          s.durationSec ||
          (singleStream && Number.isFinite(video.duration) ? Math.round(video.duration) : undefined),
      };
    });
    return {
      primary: topStreams[0],
      candidates: topStreams,
      ambiguous: topStreams.length > 1,
    };
  }

  return null;
}

/** Build a MediaCandidate for a hovered <video> element (supports both direct HTTP and MSE/blob players) */
export function buildVideoCandidate(
  video: HTMLVideoElement,
  sniffedCandidates: MediaCandidate[] = [],
  namingSettings?: Partial<FilenameRuleSettings>,
): MediaCandidate | null {
  return resolveHoverVideoCandidates(video, sniffedCandidates, namingSettings)?.primary ?? null;
}

/** Semantic check: exclude obvious header logos, button icons, tiny avatars */
export function isLikelyDecorativeImage(img: HTMLImageElement): boolean {
  const rect = img.getBoundingClientRect();
  if (rect.width < 96 || rect.height < 72) return true;
  if (img.closest('button, nav, header a[href="/"], [role="navigation"]')) {
    if (rect.width < 220 && rect.height < 120) return true;
  }
  const alt = (img.alt || '').toLowerCase();
  const cls = (img.className || '').toString().toLowerCase();
  if (/avatar|emoji|icon|spinner|skeleton|placeholder/.test(cls) && rect.width < 140) {
    return true;
  }
  if (/^icon$|^avatar$/.test(alt) && rect.width < 140) {
    return true;
  }
  return false;
}

export function isEligibleHoverImage(
  img: HTMLImageElement,
  minWidth: number,
  minHeight: number,
): boolean {
  if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return false;
  const src = img.currentSrc || img.src;
  if (!isHttpUrl(src)) return false;
  if (img.naturalWidth < minWidth || img.naturalHeight < minHeight) return false;
  const rect = img.getBoundingClientRect();
  if (rect.width < 96 || rect.height < 72) return false;
  if (isLikelyDecorativeImage(img)) return false;
  return true;
}

export function buildImageCandidate(
  img: HTMLImageElement,
  namingSettings?: Partial<FilenameRuleSettings>,
): MediaCandidate | null {
  const url = img.currentSrc || img.src;
  if (!isHttpUrl(url)) return null;
  const fmt = inferFormatFromUrl(url, 'image');
  const mediaCtx = extractMediaContext(document, location.href, img);
  const origStem = extractOriginalUrlStem(url);
  const width = img.naturalWidth || Math.round(img.getBoundingClientRect().width);
  const height = img.naturalHeight || Math.round(img.getBoundingClientRect().height);
  return {
    id: `img:${url}`,
    kind: 'image',
    url,
    previewUrl: url,
    filename: formatMediaFilename(
      {
        url,
        kind: 'image',
        ext: fmt,
        titleHint: mediaCtx.title,
        authorHint: mediaCtx.author,
        pageUrl: location.href,
        pageTitle: document.title,
        originalNameHint: origStem,
        resolution: width && height ? `${width}x${height}` : undefined,
        titleIsPageFallback: mediaCtx.titleIsPageFallback,
      },
      namingSettings,
    ),
    titleHint: mediaCtx.title,
    authorHint: mediaCtx.author,
    originalNameHint: origStem || undefined,
    format: fmt.toUpperCase(),
    width,
    height,
    isSmallOrDecorative: isLikelyDecorativeImage(img),
  };
}

export function scanPageMedia(options: ScanOptions): MediaCandidate[] {
  const dedup = new Map<string, MediaCandidate>();
  const restrictStreamMedia = isStorePolicyRestrictedMediaUrl(location.href);
  const namingSettings = options.namingSettings;

  // 1. Site-specific & generic video adapters first (higher priority)
  if (!restrictStreamMedia) {
    for (const vid of extractAdapterVideos(document, location.href, undefined, namingSettings)) {
      if (isStorePolicyRestrictedMediaUrl(vid.url)) continue;
      const key = `${vid.kind}:${vid.url}`;
      if (!dedup.has(key)) dedup.set(key, vid);
    }
  }

  // 2. Images (<img>)
  const imgs = document.querySelectorAll<HTMLImageElement>('img');
  imgs.forEach((img) => {
    if (!img.complete) return;
    const url = img.currentSrc || img.src;
    if (!isHttpUrl(url)) return;
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const isSmall =
      w < options.minWidth || h < options.minHeight || isLikelyDecorativeImage(img);
    if (isSmall && !options.includeSmall) return;

    const key = `image:${url}`;
    if (!dedup.has(key)) {
      const fmt = inferFormatFromUrl(url, 'image');
      const mediaCtx = extractMediaContext(document, location.href, img);
      const origStem = extractOriginalUrlStem(url);
      dedup.set(key, {
        id: key,
        kind: 'image',
        url,
        previewUrl: url,
        filename: formatMediaFilename(
          {
            url,
            kind: 'image',
            ext: fmt,
            titleHint: mediaCtx.title,
            authorHint: mediaCtx.author,
            pageUrl: location.href,
            pageTitle: document.title,
            originalNameHint: origStem,
            resolution: w && h ? `${w}x${h}` : undefined,
            titleIsPageFallback: mediaCtx.titleIsPageFallback,
          },
          namingSettings,
        ),
        titleHint: mediaCtx.title,
        authorHint: mediaCtx.author,
        originalNameHint: origStem || undefined,
        format: fmt.toUpperCase(),
        width: w,
        height: h,
        isSmallOrDecorative: isSmall,
      });
    }
  });

  // 3. Direct <video> / <source> & posters
  const videos = document.querySelectorAll<HTMLVideoElement>('video');
  videos.forEach((video) => {
    const src = video.currentSrc || video.src || video.querySelector('source')?.src;
    const mediaCtx = extractMediaContext(document, location.href, video);
    if (!restrictStreamMedia && isHttpUrl(src) && !isStorePolicyRestrictedMediaUrl(src)) {
      const key = `video:${src}`;
      if (!dedup.has(key)) {
        const fmt = inferFormatFromUrl(src, 'video');
        const origStem = extractOriginalUrlStem(src);
        const resLabel = video.videoHeight ? `${video.videoHeight}P` : undefined;
        dedup.set(key, {
          id: key,
          kind: 'video',
          url: src,
          previewUrl: findVideoPreviewUrl(video),
          filename: formatMediaFilename(
            {
              url: src,
              kind: 'video',
              ext: fmt,
              titleHint: mediaCtx.title,
              authorHint: mediaCtx.author,
              pageUrl: location.href,
              pageTitle: document.title,
              originalNameHint: origStem,
              resolution: resLabel,
              titleIsPageFallback: mediaCtx.titleIsPageFallback,
            },
            namingSettings,
          ),
          titleHint: mediaCtx.title,
          authorHint: mediaCtx.author,
          originalNameHint: origStem || undefined,
          format: fmt.toUpperCase(),
          width: video.videoWidth || undefined,
          height: video.videoHeight || undefined,
          durationSec: Number.isFinite(video.duration) ? Math.round(video.duration) : undefined,
          qualityLabel: resLabel || tr('rt.labelFullVideo'),
        });
      }
    }
    if (isHttpUrl(video.poster)) {
      const pKey = `image:${video.poster}`;
      if (!dedup.has(pKey)) {
        const pFmt = inferFormatFromUrl(video.poster, 'image');
        const pOrig = extractOriginalUrlStem(video.poster);
        const posterTitle = mediaCtx.title ? `${mediaCtx.title}_poster` : undefined;
        dedup.set(pKey, {
          id: pKey,
          kind: 'image',
          url: video.poster,
          previewUrl: video.poster,
          filename: formatMediaFilename(
            {
              url: video.poster,
              kind: 'image',
              ext: pFmt,
              titleHint: posterTitle,
              authorHint: mediaCtx.author,
              pageUrl: location.href,
              pageTitle: document.title,
              originalNameHint: pOrig,
              titleIsPageFallback: !posterTitle,
            },
            namingSettings,
          ),
          titleHint: posterTitle,
          authorHint: mediaCtx.author,
          originalNameHint: pOrig || undefined,
          format: pFmt.toUpperCase(),
        });
      }
    }
  });

  // 4. Direct <audio>
  if (!restrictStreamMedia) {
    const audios = document.querySelectorAll<HTMLAudioElement>('audio');
    audios.forEach((audio) => {
      const src = audio.currentSrc || audio.src || audio.querySelector('source')?.src;
      if (isHttpUrl(src) && !isStorePolicyRestrictedMediaUrl(src)) {
        const key = `audio:${src}`;
        if (!dedup.has(key)) {
          const aFmt = inferFormatFromUrl(src, 'audio');
          const aCtx = extractMediaContext(document, location.href, audio);
          const aOrig = extractOriginalUrlStem(src);
          dedup.set(key, {
            id: key,
            kind: 'audio',
            url: src,
            filename: formatMediaFilename(
              {
                url: src,
                kind: 'audio',
                ext: aFmt,
                titleHint: aCtx.title,
                authorHint: aCtx.author,
                pageUrl: location.href,
                pageTitle: document.title,
                originalNameHint: aOrig,
                titleIsPageFallback: aCtx.titleIsPageFallback,
              },
              namingSettings,
            ),
            titleHint: aCtx.title,
            authorHint: aCtx.author,
            originalNameHint: aOrig || undefined,
            format: aFmt.toUpperCase(),
            durationSec: Number.isFinite(audio.duration) ? Math.round(audio.duration) : undefined,
          });
        }
      }
    });
  }

  return Array.from(dedup.values());
}
