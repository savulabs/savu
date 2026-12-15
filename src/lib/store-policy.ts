import type { StoreFlavor } from './types';

// Chrome Web Store policy strictly prohibits downloading video/audio streams from YouTube.
const YOUTUBE_MEDIA_HOST_RE =
  /(?:^|\.)(?:youtube\.com|youtu\.be|youtube-nocookie\.com|googlevideo\.com)$/i;

function getRuntimeFlavor(): StoreFlavor {
  return typeof __SAVU_FLAVOR__ !== 'undefined' ? __SAVU_FLAVOR__ : 'full';
}

/**
 * Returns true when video/audio sniffing or downloading from `rawUrl` must be
 * disabled to comply with Chrome Web Store policies (`chrome-store` flavor only).
 */
export function isStorePolicyRestrictedMediaUrl(
  rawUrl: string | null | undefined,
  flavor: StoreFlavor = getRuntimeFlavor(),
): boolean {
  if (flavor !== 'chrome-store' || !rawUrl) return false;
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return YOUTUBE_MEDIA_HOST_RE.test(host);
  } catch {
    return false;
  }
}
