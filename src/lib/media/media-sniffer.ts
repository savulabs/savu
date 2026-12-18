import {
  cleanMediaTitleHint,
  extractOriginalUrlStem,
  inferFilenameFromUrl,
  sanitizeFilename,
} from '../filename';
import { tr } from '../i18n';
import { isStorePolicyRestrictedMediaUrl } from '../store-policy';
import type { MediaCandidate } from '../types';

export interface SniffedEntry {
  url: string;
  cleanKey: string;
  dirKey: string;
  /** Optional shared media identity extracted from query params or path (e.g. vid/cid) */
  mediaId?: string;
  /** Optional CDN-shard & signed-prefix normalized directory key */
  normDirKey?: string;
  kind: 'video' | 'audio';
  format: string;
  contentType: string;
  sizeBytes?: number;
  isDashSplit?: boolean;
  isM3u8?: boolean;
  firstSeenAt: number;
  lastActiveAt: number;
}

const MAX_PER_TAB = 60;
const tabStreams = new Map<number, Map<string, SniffedEntry>>();

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|flv|m4s|m3u8)(?:$|\?)/i;
const AUDIO_EXT_RE = /\.(mp3|m4a|wav|ogg|opus|flac|aac)(?:$|\?)/i;

// Common DASH split-track URL patterns (Douyin/ByteDance media-audio-und-mp4a.mp4, Shaka, Dash.js, Bilibili)
// Note: avoid bare `avc1`/`hvc1` and generic `/video/` because muxed progressive MP4s on X (Twitter)
// and Douyin (`/video/tos/cn/...`) match those paths even though they already carry embedded audio.
const DASH_SPLIT_AUDIO_RE =
  /(?:^|[/_.-])(?:media-audio|audio-only|audio_only|a_track|audio_track|mp4a)(?:[/_.-]|$)|\/audio\/|302\d\d\.m4s/i;
const DASH_SPLIT_VIDEO_RE =
  /(?:^|[/_.-])(?:media-video|video-only|video_only|v_track|video_track)(?:[/_.-]|$)/i;

const SHARED_MEDIA_ID_PARAMS = ['vid', 'video_id', 'item_id', 'aweme_id', 'media_id', 'group_id', 'cid'] as const;
const STREAM_IDENTITY_PARAMS = [
  ...SHARED_MEDIA_ID_PARAMS,
  'file_id',
  'fileid',
  'id',
  'rc',
  'key',
] as const;

const GENERIC_BUCKET_LEAF_RE =
  /^(?:video|videos|audio|audios|media|stream|streams|hls|dash|mp4|vod|static|tos-[a-z0-9-]+)$/i;
const HEX_SIG_SEG_RE = /^[a-f0-9]{16,}$/i;
const HEX_TS_SEG_RE = /^[a-f0-9]{6,12}$/i;

const DASH_PAIR_MAX_DELTA_MS = 4_000;
const OPAQUE_PAIR_MAX_DELTA_MS = 1_500;
const ABR_COACTIVE_MAX_DELTA_MS = 3_500;

const BYTEDANCE_CDN_HOST_RE =
  /(?:^|\.)(?:douyinvod\.com|zjcdn\.com|bytevcloud\.com|bytedance\.com|ixigua\.com|amemv\.com|snssdk\.com|toutiaovod\.com|bytegoofy\.com)$/i;
const TOS_BUCKET_SEG_RE = /^tos-[a-z0-9-]+$/i;

// Numbered/chunked fMP4 HLS segments (moof-only fragments without a moov box, e.g. X/Twitter video.twimg.com)
const HLS_FMP4_SLICE_RE =
  /(?:^|\/)(?:(?:seg|segment|chunk|frag|part|media|audio|video)[_-]?\d+|\d{1,6})\.m4s(?:$|\?)/i;
const BILIBILI_DASH_HOST_RE = /(?:^|\.)(?:bilivideo\.com|bilivideo\.cn|hdslb\.com|akamaized\.net)$/i;
const HLS_ONLY_M4S_HOST_RE = /(?:^|\.)(?:twimg\.com|vimeocdn\.com|redd\.it)$/i;
const HLS_VARIANT_SUBPLAYLIST_RE = /\/(?:avc1|hvc1|hev1|av01|mp4a|video|audio)\/\d|\/\d{3,4}x\d{3,4}\//i;

function getUrlOrigin(rawUrl: string): string {
  try {
    return new URL(rawUrl).origin;
  } catch {
    return '';
  }
}

function getUrlHost(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function isLikelyHlsFmp4Segment(url: string): boolean {
  if (!/\.m4s(?:$|\?)/i.test(url)) return false;
  const host = getUrlHost(url);
  if (BILIBILI_DASH_HOST_RE.test(host)) return false;
  if (HLS_ONLY_M4S_HOST_RE.test(host)) return true;
  try {
    const pathname = new URL(url).pathname;
    return HLS_FMP4_SLICE_RE.test(pathname);
  } catch {
    return HLS_FMP4_SLICE_RE.test(url);
  }
}

function isLikelyHlsSubPlaylist(url: string): boolean {
  try {
    return HLS_VARIANT_SUBPLAYLIST_RE.test(new URL(url).pathname);
  } catch {
    return HLS_VARIANT_SUBPLAYLIST_RE.test(url);
  }
}

function extractHlsGroupKey(url: string): string {
  try {
    const u = new URL(url);
    const segs = u.pathname.split('/').filter(Boolean);
    // e.g. video.twimg.com/ext_tw_video/<videoId>/... -> group by origin + first 2 segments
    const prefixCount = segs.length >= 2 ? 2 : segs.length;
    return `${u.origin}/${segs.slice(0, prefixCount).join('/')}`;
  } catch {
    return '';
  }
}

function getHeader(
  headers: chrome.webRequest.HttpHeader[] | undefined,
  name: string,
): string | undefined {
  if (!headers) return undefined;
  const lower = name.toLowerCase();
  return headers.find((h) => h.name.toLowerCase() === lower)?.value;
}

function getHostFamily(rawUrl: string): string {
  const host = getUrlHost(rawUrl);
  if (!host) return '';
  if (BYTEDANCE_CDN_HOST_RE.test(host)) return 'bytedance-cdn';
  if (BILIBILI_DASH_HOST_RE.test(host)) return 'bilibili-cdn';
  const parts = host.split('.').filter(Boolean);
  if (parts.length <= 2) return host;
  const last = parts[parts.length - 1];
  const secondLast = parts[parts.length - 2];
  if (last.length === 2 && /^(?:co|com|net|org|gov|edu)$/.test(secondLast) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function isGenericBucketDir(dirPath: string): boolean {
  const segs = dirPath.split('/').filter(Boolean);
  if (segs.length === 0) return true;
  const leaf = segs[segs.length - 1];
  if (GENERIC_BUCKET_LEAF_RE.test(leaf)) return true;
  // ByteDance TOS stores each track (video vs audio) under its own per-object hash directory:
  // /video/tos/cn/tos-cn-ve-15/<objHash>/media-video-hvc1 vs /video/tos/cn/tos-cn-ve-15/<otherHash>/media-audio-und-mp4a
  if (segs.length >= 2 && TOS_BUCKET_SEG_RE.test(segs[segs.length - 2])) {
    return true;
  }
  return false;
}

/**
 * Extract an explicit shared media ID that links a video track and its audio track
 * across different CDN shards or signed URL prefixes (e.g. ?vid=..., Bilibili cid, ByteDance v0... id).
 */
export function extractMediaId(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    for (const key of SHARED_MEDIA_ID_PARAMS) {
      const val = u.searchParams.get(key)?.trim();
      if (val) return `q:${key}:${val}`;
    }
    const biliMatch = u.pathname.match(/\/upgcxcode\/\d+\/\d+\/(\d+)(?:\/|$)/i);
    if (biliMatch?.[1]) return `bili:${biliMatch[1]}`;
    const bdMatch = u.pathname.match(/\/(v0[0-9a-z]{18,})(?:\/|$)/i);
    if (bdMatch?.[1]) return `bd:${bdMatch[1].toLowerCase()}`;
    return '';
  } catch {
    return '';
  }
}

/**
 * Normalize directory key across CDN edge shards (`v26-web.douyinvod.com` vs `v3-web.douyinvod.com`)
 * and strip leading hex signature/timestamp prefixes (`/<hex_sig>/<hex_ts>/...`).
 * Returns `''` for generic shared bucket directories (e.g. `/video/tos/cn/tos-cn-ve-...`) so
 * distinct videos stored in the same flat bucket never collide.
 */
export function extractNormDirKey(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const fam = getHostFamily(rawUrl);
    if (!fam) return '';
    const segs = u.pathname.split('/').filter(Boolean);
    if (segs.length <= 1) return '';
    // Drop the trailing filename / object leaf segment
    const dirSegs = segs.slice(0, -1);
    // Strip leading signed CDN prefix like /<32-hex-sig>/<8-hex-ts>/...
    let start = 0;
    if (dirSegs.length >= 2 && HEX_SIG_SEG_RE.test(dirSegs[0]) && HEX_TS_SEG_RE.test(dirSegs[1])) {
      start = 2;
    } else if (dirSegs.length >= 1 && HEX_SIG_SEG_RE.test(dirSegs[0])) {
      start = 1;
    }
    const normSegs = dirSegs.slice(start);
    if (normSegs.length === 0) return '';
    const normPath = `/${normSegs.join('/')}`;
    if (isGenericBucketDir(normPath)) return '';
    return `${fam}${normPath}`;
  } catch {
    return '';
  }
}

function extractDirKey(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const idx = u.pathname.lastIndexOf('/');
    const dir = idx > 0 ? u.pathname.slice(0, idx) : '/';
    return `${u.origin}${dir}`;
  } catch {
    return '';
  }
}

/**
 * Strip byte-range query params & transient cache busters so segmented range fetches
 * of the same stream deduplicate cleanly into one entry without colliding distinct videos
 * that share a generic CDN pathname (differing only by identity query params like `vid`).
 */
export function buildStreamKey(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    u.hash = '';
    for (const p of ['range', 'bytestart', 'byteend', 'rbuf', 'rn', '_t']) {
      u.searchParams.delete(p);
    }
    // For DASH .m4s or named media-video/media-audio .mp4 tracks, keep pathname + any stable identity params
    if (/\.m4s$/i.test(u.pathname) || DASH_SPLIT_AUDIO_RE.test(u.pathname) || DASH_SPLIT_VIDEO_RE.test(u.pathname)) {
      const idPairs: string[] = [];
      for (const key of STREAM_IDENTITY_PARAMS) {
        const val = u.searchParams.get(key)?.trim();
        if (val) idPairs.push(`${key}=${val}`);
      }
      return idPairs.length > 0 ? `${u.origin}${u.pathname}?${idPairs.join('&')}` : `${u.origin}${u.pathname}`;
    }
    return u.toString();
  } catch {
    return rawUrl;
  }
}

export function classifyResponse(
  url: string,
  contentType: string,
  sizeBytes?: number,
): Omit<SniffedEntry, 'url' | 'cleanKey' | 'dirKey' | 'firstSeenAt' | 'lastActiveAt'> | null {
  const ct = contentType.toLowerCase().split(';')[0].trim();

  // Exclude obvious non-media & tiny tracking pings
  if (ct.startsWith('text/') || ct.startsWith('image/') || ct === 'application/json') {
    return null;
  }

  // Exclude raw MPEG-TS (.ts) and numbered fMP4 (.m4s / video/iso.segment) HLS segments so users see
  // the unified .m3u8 playlist instead of dozens of moof-only slices that lack a moov box
  if (
    ct === 'video/mp2t' ||
    /\.ts(?:$|\?)/i.test(url) ||
    isLikelyHlsFmp4Segment(url) ||
    (ct === 'video/iso.segment' && !BILIBILI_DASH_HOST_RE.test(getUrlHost(url)))
  ) {
    return null;
  }

  // HLS manifest
  if (
    ct === 'application/vnd.apple.mpegurl' ||
    ct === 'application/x-mpegurl' ||
    /\.m3u8(?:$|\?)/i.test(url)
  ) {
    return {
      kind: 'video',
      format: 'HLS',
      contentType: ct || 'application/vnd.apple.mpegurl',
      sizeBytes,
      isM3u8: true,
    };
  }

  // Ignore tiny range probes (< 24 KB) unless m3u8
  if (sizeBytes !== undefined && sizeBytes > 0 && sizeBytes < 24_000) {
    return null;
  }

  let pathname = url;
  try {
    pathname = new URL(url).pathname;
  } catch {
    // ignore
  }

  // 1. Bilibili / DASH .m4s tracks
  if (/\.m4s(?:$|\?)/i.test(url)) {
    const isAudio =
      ct.startsWith('audio/') ||
      DASH_SPLIT_AUDIO_RE.test(pathname) ||
      /audio/i.test(pathname) ||
      (sizeBytes !== undefined && sizeBytes < 4_500_000 && /30216|30232|30280/.test(url));
    return {
      kind: isAudio ? 'audio' : 'video',
      format: 'M4S',
      contentType: ct || (isAudio ? 'audio/mp4' : 'video/mp4'),
      sizeBytes,
      isDashSplit: true,
    };
  }

  // 2. Split DASH tracks packaged with .mp4 extension or Douyin/ByteDance audio_mp4 tracks
  // Guard standalone audio files (.mp3/.wav/.ogg/.opus/.flac) so /audio/song.mp3 isn't misclassified as DASH M4A.
  const isStandaloneAudioExt = /\.(mp3|wav|ogg|opus|flac)(?:$|\?)/i.test(url);
  if (
    !isStandaloneAudioExt &&
    (DASH_SPLIT_AUDIO_RE.test(pathname) ||
      /mime_type=audio_(?:mp4|webm|aac)/i.test(url) ||
      (BYTEDANCE_CDN_HOST_RE.test(getUrlHost(url)) && ct.startsWith('audio/')) ||
      (ct === 'audio/mp4' && !/\.m4a(?:$|\?)/i.test(url)))
  ) {
    return {
      kind: 'audio',
      format: 'M4A',
      contentType: ct || 'audio/mp4',
      sizeBytes,
      isDashSplit: true,
    };
  }
  if (
    DASH_SPLIT_VIDEO_RE.test(pathname) &&
    (ct.startsWith('video/') ||
      ct === 'application/octet-stream' ||
      ct === '' ||
      /\.mp4(?:$|\?)/i.test(url))
  ) {
    return {
      kind: 'video',
      format: 'MP4',
      contentType: ct && ct.startsWith('video/') ? ct : 'video/mp4',
      sizeBytes,
      isDashSplit: true,
    };
  }

  // 3. Audio by MIME or extension (MUST run BEFORE VIDEO_EXT_RE so audio/mp4 never gets misclassified as video)
  if (ct.startsWith('audio/') || AUDIO_EXT_RE.test(url)) {
    const extMatch = url.match(AUDIO_EXT_RE);
    const fmt = (
      extMatch?.[1] ||
      ct.replace('audio/', '').replace('mpeg', 'mp3').replace('mp4', 'm4a') ||
      'mp3'
    ).toUpperCase();
    return {
      kind: 'audio',
      format: fmt,
      contentType: ct || 'audio/mpeg',
      sizeBytes,
    };
  }

  // 4. Direct Video by MIME or extension
  if (ct.startsWith('video/') || VIDEO_EXT_RE.test(url)) {
    const extMatch = url.match(VIDEO_EXT_RE);
    const fmt = (
      extMatch?.[1] ||
      ct.replace('video/', '').replace('quicktime', 'mov') ||
      'mp4'
    ).toUpperCase();
    return {
      kind: 'video',
      format: fmt === 'X-FLV' ? 'FLV' : fmt,
      contentType: ct || 'video/mp4',
      sizeBytes,
    };
  }

  return null;
}

export function initMediaSniffer(onTabChange?: (tabId: number) => void): void {
  if (!chrome.webRequest?.onResponseStarted) return;

  chrome.webRequest.onResponseStarted.addListener(
    (details) => {
      if (details.tabId < 0) return;
      if (details.statusCode < 200 || details.statusCode >= 300) return;
      if (details.initiator?.startsWith('chrome-extension://')) return;
      if (
        isStorePolicyRestrictedMediaUrl(details.url) ||
        isStorePolicyRestrictedMediaUrl(details.initiator) ||
        isStorePolicyRestrictedMediaUrl((details as { documentUrl?: string }).documentUrl)
      ) {
        return;
      }

      const contentType = getHeader(details.responseHeaders, 'content-type') || '';
      const contentLengthRaw = getHeader(details.responseHeaders, 'content-length');
      const contentRangeRaw = getHeader(details.responseHeaders, 'content-range');

      let sizeBytes: number | undefined;
      if (contentRangeRaw) {
        // Prefer total size from Content-Range: bytes 0-1023/52428800
        const totalMatch = contentRangeRaw.match(/\/(\d+)$/);
        if (totalMatch) sizeBytes = Number(totalMatch[1]);
      }
      if (!sizeBytes && contentLengthRaw) {
        const parsed = Number(contentLengthRaw);
        if (Number.isFinite(parsed) && parsed > 0) sizeBytes = parsed;
      }

      const classified = classifyResponse(details.url, contentType, sizeBytes);
      if (!classified) return;

      let map = tabStreams.get(details.tabId);
      if (!map) {
        map = new Map();
        tabStreams.set(details.tabId, map);
      }

      const cleanKey = buildStreamKey(details.url);
      const dirKey = extractDirKey(details.url);
      const mediaId = extractMediaId(details.url) || undefined;
      const normDirKey = extractNormDirKey(details.url) || undefined;
      const prev = map.get(cleanKey);
      const prevSize = map.size;
      const now = Date.now();
      // Keep the larger known size, preserve firstSeenAt, and refresh lastActiveAt + latest signed URL
      map.set(cleanKey, {
        ...classified,
        url: details.url,
        cleanKey,
        dirKey,
        mediaId,
        normDirKey,
        sizeBytes: Math.max(prev?.sizeBytes ?? 0, classified.sizeBytes ?? 0) || undefined,
        firstSeenAt: prev?.firstSeenAt ?? now,
        lastActiveAt: now,
      });

      if (map.size > MAX_PER_TAB) {
        const oldestKey = map.keys().next().value;
        if (oldestKey) map.delete(oldestKey);
      }

      if (map.size !== prevSize) {
        onTabChange?.(details.tabId);
      }
    },
    { urls: ['<all_urls>'] },
    ['responseHeaders'],
  );

  chrome.tabs.onRemoved.addListener((tabId) => {
    tabStreams.delete(tabId);
  });

  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.url) {
      // Clear stale streams when user navigates to a new page/video
      tabStreams.delete(tabId);
      onTabChange?.(tabId);
    }
  });
}

export function buildSniffedCandidatesFromEntries(
  rawEntries: SniffedEntry[],
  pageTitle?: string,
): MediaCandidate[] {
  if (rawEntries.length === 0) return [];

  // Order by most recently active stream first (critical for feed-style sites like Douyin)
  const sortedEntries = [...rawEntries].sort((a, b) => b.lastActiveAt - a.lastActiveAt);

  // If an origin already serves HLS (.m3u8) playlists in this tab, suppress non-Bilibili .m4s segments
  // from that origin (they are fMP4 HLS slices without a moov box, not standalone DASH files).
  const m3u8Origins = new Set(
    sortedEntries.filter((e) => e.isM3u8).map((e) => getUrlOrigin(e.url)).filter(Boolean),
  );
  const entries = sortedEntries.filter((e) => {
    if (e.format === 'M4S' && !e.isM3u8) {
      const origin = getUrlOrigin(e.url);
      if (origin && m3u8Origins.has(origin) && !BILIBILI_DASH_HOST_RE.test(getUrlHost(e.url))) {
        return false;
      }
    }
    return true;
  });

  // Group HLS playlists so when a Master .m3u8 exists (e.g. X/Twitter .../pl/xxx.m3u8),
  // we prefer the Master (which carries both video + audio) over silent variant sub-playlists
  // (.../pl/avc1/1280x720/xxx.m3u8 or .../pl/mp4a/128000/xxx.m3u8), while inheriting newest activity.
  const masterGroups = new Map<string, SniffedEntry>();
  const groupMaxActivity = new Map<string, number>();
  for (const e of entries) {
    if (!e.isM3u8) continue;
    const gKey = extractHlsGroupKey(e.url);
    if (!gKey) continue;
    groupMaxActivity.set(gKey, Math.max(groupMaxActivity.get(gKey) ?? 0, e.lastActiveAt));
    if (!isLikelyHlsSubPlaylist(e.url) && !masterGroups.has(gKey)) {
      masterGroups.set(gKey, e);
    }
  }

  const out: MediaCandidate[] = [];

  // Multi-tier DASH video+audio track pairing:
  // Tier 1: Exact shared `mediaId` (works across CDN edge shards & signed prefixes)
  // Tier 2: Exact normalized directory `normDirKey` (shard & hex-signature agnostic, excludes generic buckets)
  // Tier 3: Exact non-generic `dirKey`
  // Tier 4: Strict 1-to-1 greedy matching by `firstSeenAt` (NEVER `lastActiveAt`, which breaks during feed preload!)
  //         restricted to the same host family and a tight window (<= 2.5s for explicit split, <= 1.5s for opaque tracks).
  const getEntryMediaId = (e: SniffedEntry) => e.mediaId ?? extractMediaId(e.url);
  const getEntryNormDir = (e: SniffedEntry) => e.normDirKey ?? extractNormDirKey(e.url);
  const getSpecificDirKey = (e: SniffedEntry) => {
    if (!e.dirKey) return '';
    try {
      const segs = new URL(e.url).pathname.split('/').filter(Boolean);
      segs.pop();
      return isGenericBucketDir(`/${segs.join('/')}`) ? '' : e.dirKey;
    } catch {
      return '';
    }
  };

  const dashAudios = entries.filter((e) => e.isDashSplit && e.kind === 'audio');
  const allNonHlsVideos = entries.filter((e) => e.kind === 'video' && !e.isM3u8);

  const audioByMediaId = new Map<string, SniffedEntry>();
  const audioByNormDir = new Map<string, SniffedEntry>();
  const audioByDir = new Map<string, SniffedEntry>();
  for (const a of dashAudios) {
    const mid = getEntryMediaId(a);
    if (mid && !audioByMediaId.has(mid)) audioByMediaId.set(mid, a);
    const nd = getEntryNormDir(a);
    if (nd && !audioByNormDir.has(nd)) audioByNormDir.set(nd, a);
    const dk = getSpecificDirKey(a);
    if (dk && !audioByDir.has(dk)) audioByDir.set(dk, a);
  }

  const matchedAudioByVideoKey = new Map<string, SniffedEntry>();
  const pairedAudioKeys = new Set<string>();
  const dashVideoKeys = new Set<string>();

  // Phases 1-3: Deterministic matches (multiple video qualities of the same clip may legitimately share one audio track)
  for (const v of allNonHlsVideos) {
    if (v.isDashSplit) dashVideoKeys.add(v.cleanKey);
    const mid = getEntryMediaId(v);
    const nd = getEntryNormDir(v);
    const dk = getSpecificDirKey(v);
    const detAudio =
      (mid ? audioByMediaId.get(mid) : undefined) ||
      (nd ? audioByNormDir.get(nd) : undefined) ||
      (dk ? audioByDir.get(dk) : undefined);
    if (detAudio) {
      matchedAudioByVideoKey.set(v.cleanKey, detAudio);
      pairedAudioKeys.add(detAudio.cleanKey);
      dashVideoKeys.add(v.cleanKey);
    }
  }

  // Phase 4: Strict 1-to-1 temporal pairing by `firstSeenAt` for remaining unmatched tracks on the same host family
  const unclaimedAudios = dashAudios.filter((a) => !pairedAudioKeys.has(a.cleanKey));
  const unmatchedVideos = allNonHlsVideos.filter((v) => !matchedAudioByVideoKey.has(v.cleanKey));

  if (unclaimedAudios.length > 0 && unmatchedVideos.length > 0) {
    interface PairCandidate {
      v: SniffedEntry;
      a: SniffedEntry;
      delta: number;
      explicit: boolean;
    }
    const pairCandidates: PairCandidate[] = [];
    for (const v of unmatchedVideos) {
      const vFam = getHostFamily(v.url);
      if (!vFam) continue;
      const vMid = getEntryMediaId(v);
      const vNd = getEntryNormDir(v);
      const maxGap = v.isDashSplit ? DASH_PAIR_MAX_DELTA_MS : OPAQUE_PAIR_MAX_DELTA_MS;

      for (const a of unclaimedAudios) {
        if (getHostFamily(a.url) !== vFam) continue;
        // Never pair tracks whose explicit IDs or specific directories disagree
        const aMid = getEntryMediaId(a);
        if (vMid && aMid && vMid !== aMid) continue;
        const aNd = getEntryNormDir(a);
        if (vNd && aNd && vNd !== aNd) continue;

        const delta = Math.abs(a.firstSeenAt - v.firstSeenAt);
        if (delta <= maxGap) {
          pairCandidates.push({ v, a, delta, explicit: Boolean(v.isDashSplit) });
        }
      }
    }

    // Prefer explicit DASH split tracks first, then closest `firstSeenAt` delta
    pairCandidates.sort((x, y) => {
      if (x.explicit !== y.explicit) return x.explicit ? -1 : 1;
      return x.delta - y.delta;
    });

    const assignedVideos = new Set<string>();
    const assignedAudios = new Set<string>();
    for (const pc of pairCandidates) {
      if (assignedVideos.has(pc.v.cleanKey) || assignedAudios.has(pc.a.cleanKey)) continue;
      assignedVideos.add(pc.v.cleanKey);
      assignedAudios.add(pc.a.cleanKey);
      matchedAudioByVideoKey.set(pc.v.cleanKey, pc.a);
      pairedAudioKeys.add(pc.a.cleanKey);
      dashVideoKeys.add(pc.v.cleanKey);
    }
  }

  // Phase 5: ABR / Quality-Switch rescue for remaining unmatched explicit DASH video tracks
  // (e.g. Douyin starts at 540P + audio at t=0, then upgrades to 720P/1080P at t=6s while keeping the same audio stream)
  const stillUnmatchedExplicitVideos = allNonHlsVideos.filter(
    (v) => v.isDashSplit && !matchedAudioByVideoKey.has(v.cleanKey),
  );
  if (stillUnmatchedExplicitVideos.length > 0 && dashAudios.length > 0) {
    for (const v of stillUnmatchedExplicitVideos) {
      const vFam = getHostFamily(v.url);
      if (!vFam) continue;
      const vMid = getEntryMediaId(v);
      const vNd = getEntryNormDir(v);
      let bestAudio: SniffedEntry | undefined;
      let bestScore = Number.POSITIVE_INFINITY;
      for (const a of dashAudios) {
        if (getHostFamily(a.url) !== vFam) continue;
        const aMid = getEntryMediaId(a);
        if (vMid && aMid && vMid !== aMid) continue;
        const aNd = getEntryNormDir(a);
        if (vNd && aNd && vNd !== aNd) continue;
        const activeDelta = Math.abs(a.lastActiveAt - v.lastActiveAt);
        if (activeDelta > ABR_COACTIVE_MAX_DELTA_MS) continue;
        // Prefer unclaimed audio tracks, then closest co-active timestamp
        const score = activeDelta + (pairedAudioKeys.has(a.cleanKey) ? 500 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestAudio = a;
        }
      }
      if (bestAudio) {
        matchedAudioByVideoKey.set(v.cleanKey, bestAudio);
        pairedAudioKeys.add(bestAudio.cleanKey);
        dashVideoKeys.add(v.cleanKey);
      }
    }
  }

  const cleanedPageTitle = cleanMediaTitleHint(pageTitle);

  for (const v of allNonHlsVideos) {
    if (!dashVideoKeys.has(v.cleanKey)) continue;
    const matchedAudio = matchedAudioByVideoKey.get(v.cleanKey);
    const origStem = extractOriginalUrlStem(v.url);
    const stem = sanitizeFilename(cleanedPageTitle || 'sniffed_video');
    out.push({
      id: `sniff_dash:${v.cleanKey}`,
      kind: 'video',
      url: v.url,
      audioUrl: matchedAudio?.url,
      filename: `${stem || 'sniffed_video'}.mp4`,
      titleHint: cleanedPageTitle || undefined,
      originalNameHint: origStem || undefined,
      format: 'DASH',
      sizeBytes: (v.sizeBytes ?? 0) + (matchedAudio?.sizeBytes ?? 0) || undefined,
      qualityLabel: matchedAudio ? tr('rt.labelDashMux') : tr('rt.labelVideoOnly'),
      requiresMux: true,
      lastActiveAt: Math.max(v.lastActiveAt, matchedAudio?.lastActiveAt ?? 0),
    });
  }

  for (const e of entries) {
    if (dashVideoKeys.has(e.cleanKey)) continue;
    if (e.isDashSplit && e.kind === 'audio' && pairedAudioKeys.has(e.cleanKey)) continue;
    const origStem = extractOriginalUrlStem(e.url);
    if (e.isM3u8) {
      const gKey = extractHlsGroupKey(e.url);
      if (gKey && masterGroups.has(gKey) && isLikelyHlsSubPlaylist(e.url)) {
        continue;
      }
      const stem = sanitizeFilename(cleanedPageTitle || 'hls_media');
      out.push({
        id: `sniff_hls:${e.cleanKey}`,
        kind: 'video',
        url: e.url,
        filename: `${stem || 'hls_media'}.mp4`,
        titleHint: cleanedPageTitle || undefined,
        originalNameHint: origStem || undefined,
        format: 'HLS',
        sizeBytes: e.sizeBytes,
        qualityLabel: tr('rt.labelHlsStream'),
        requiresMux: true,
        lastActiveAt: (gKey && groupMaxActivity.get(gKey)) || e.lastActiveAt,
      });
      continue;
    }

    out.push({
      id: `sniff:${e.kind}:${e.cleanKey}`,
      kind: e.kind,
      url: e.url,
      filename: inferFilenameFromUrl(e.url, e.kind, cleanedPageTitle || undefined),
      titleHint: cleanedPageTitle || undefined,
      originalNameHint: origStem || undefined,
      format: e.format,
      sizeBytes: e.sizeBytes,
      qualityLabel: e.kind === 'video' ? tr('rt.labelSniffedVideo') : tr('rt.labelSniffedAudio'),
      lastActiveAt: e.lastActiveAt,
    });
  }

  out.sort((a, b) => (b.lastActiveAt ?? 0) - (a.lastActiveAt ?? 0));
  return out;
}

export function getSniffedCandidatesForTab(tabId: number, pageTitle?: string): MediaCandidate[] {
  const map = tabStreams.get(tabId);
  if (!map || map.size === 0) return [];
  return buildSniffedCandidatesFromEntries(Array.from(map.values()), pageTitle);
}
