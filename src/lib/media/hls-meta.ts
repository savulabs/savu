export interface HlsManifestMeta {
  url: string;
  isMaster: boolean;
  isLive: boolean;
  durationSec?: number;
  segmentCount?: number;
  width?: number;
  height?: number;
  bandwidthKbps?: number;
  variantCount?: number;
  hasSubtitles?: boolean;
  shortLabel?: string;
  /** Resolved lowest-bandwidth variant sub-playlist URL for lightweight duration probing */
  probeVariantUrl?: string;
}

function parseAttrList(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([A-Z0-9-]+)=("([^"]*)"|([^,]*))/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    attrs[m[1].toUpperCase()] = m[3] !== undefined ? m[3] : (m[4] || '').trim();
  }
  return attrs;
}

export function formatDurationShort(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '0:00';
  const rounded = Math.round(totalSec);
  const h = Math.floor(rounded / 3600);
  const m = Math.floor((rounded % 3600) / 60);
  const s = rounded % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function inferResolutionFromUrl(rawUrl: string): { width?: number; height?: number } {
  try {
    const pathname = new URL(rawUrl).pathname;
    const dimMatch = pathname.match(/(?:^|[/_.-])(\d{3,4})x(\d{3,4})(?:[/_.-]|$)/i);
    if (dimMatch) {
      const w = Number(dimMatch[1]);
      const h = Number(dimMatch[2]);
      if (w >= 160 && h >= 120 && w <= 7680 && h <= 4320) {
        return { width: w, height: h };
      }
    }
    const pMatch = pathname.match(/(?:^|[/_.-])(2160|1440|1080|720|540|480|360)p(?:[/_.-]|$)/i);
    if (pMatch) {
      return { height: Number(pMatch[1]) };
    }
  } catch {
    // ignore
  }
  return {};
}

function buildShortUrlLabel(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const segs = u.pathname.split('/').filter(Boolean);
    if (segs.length === 0) return u.hostname;
    const tail = segs.slice(-2).join('/');
    return tail.length > 34 ? `…${tail.slice(-33)}` : tail;
  } catch {
    return rawUrl.slice(-32);
  }
}

/**
 * Parses an HLS `.m3u8` playlist text into user-readable metadata (resolution, duration,
 * segment count, bitrate, variant count, live/master flags) without downloading media segments.
 */
export function parseHlsManifestMeta(text: string, url: string): HlsManifestMeta {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const isMaster = lines.some((l) => l.startsWith('#EXT-X-STREAM-INF:'));
  const hasSubtitles = lines.some(
    (l) => l.startsWith('#EXT-X-MEDIA:') && /TYPE=SUBTITLES/i.test(l),
  );
  const shortLabel = buildShortUrlLabel(url);

  if (isMaster) {
    let bestWidth: number | undefined;
    let bestHeight: number | undefined;
    let bestArea = 0;
    let maxBandwidth = 0;
    let minVariantBw = Number.POSITIVE_INFINITY;
    let probeVariantUrl: string | undefined;
    let variantCount = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.startsWith('#EXT-X-STREAM-INF:')) continue;
      variantCount++;
      const attrs = parseAttrList(line.slice('#EXT-X-STREAM-INF:'.length));
      const bw = Number(attrs.BANDWIDTH || attrs['AVERAGE-BANDWIDTH']) || 0;
      if (bw > maxBandwidth) maxBandwidth = bw;
      if (attrs.RESOLUTION) {
        const [wStr, hStr] = attrs.RESOLUTION.toLowerCase().split('x');
        const w = Number(wStr);
        const h = Number(hStr);
        if (w > 0 && h > 0 && w * h > bestArea) {
          bestArea = w * h;
          bestWidth = w;
          bestHeight = h;
        }
      }
      // Find the variant URI line immediately following #EXT-X-STREAM-INF
      let uriLine = '';
      for (let j = i + 1; j < lines.length; j++) {
        const next = lines[j];
        if (!next) continue;
        if (next.startsWith('#')) {
          if (next.startsWith('#EXT-X-STREAM-INF:')) break;
          continue;
        }
        uriLine = next;
        break;
      }
      if (uriLine) {
        try {
          const resolved = new URL(uriLine, url).href;
          const sortBw = bw > 0 ? bw : Number.MAX_SAFE_INTEGER;
          if (!probeVariantUrl || sortBw < minVariantBw) {
            minVariantBw = sortBw;
            probeVariantUrl = resolved;
          }
        } catch {
          // ignore malformed variant URI
        }
      }
    }

    return {
      url,
      isMaster: true,
      isLive: false,
      width: bestWidth,
      height: bestHeight,
      bandwidthKbps: maxBandwidth > 0 ? Math.round(maxBandwidth / 1000) : undefined,
      variantCount,
      hasSubtitles,
      shortLabel,
      probeVariantUrl,
    };
  }

  let totalSec = 0;
  let segmentCount = 0;
  let hasEndlist = false;
  for (const line of lines) {
    if (line.startsWith('#EXTINF:')) {
      const val = parseFloat(line.slice('#EXTINF:'.length));
      if (Number.isFinite(val) && val > 0) {
        totalSec += val;
        segmentCount++;
      }
    } else if (line.startsWith('#EXT-X-ENDLIST')) {
      hasEndlist = true;
    }
  }

  const inferred = inferResolutionFromUrl(url);
  return {
    url,
    isMaster: false,
    isLive: segmentCount > 0 && !hasEndlist,
    durationSec: totalSec > 0 ? Math.round(totalSec * 10) / 10 : undefined,
    segmentCount: segmentCount > 0 ? segmentCount : undefined,
    width: inferred.width,
    height: inferred.height,
    hasSubtitles,
    shortLabel,
  };
}
