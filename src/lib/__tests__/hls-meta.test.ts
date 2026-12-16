import { describe, expect, it } from 'vitest';
import { formatDurationShort, parseHlsManifestMeta } from '../media/hls-meta';

describe('hls-meta manifest parser', () => {
  it('parses a VOD media playlist duration, segment count, and URL resolution', () => {
    const m3u8 = [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      '#EXT-X-TARGETDURATION:6',
      '#EXTINF:5.000,',
      'seg0.ts',
      '#EXTINF:5.200,',
      'seg1.ts',
      '#EXTINF:4.800,',
      'seg2.ts',
      '#EXT-X-ENDLIST',
    ].join('\n');

    const meta = parseHlsManifestMeta(m3u8, 'https://cdn.liblib.tv/vid/abc123/1080p/index.m3u8');
    expect(meta.isMaster).toBe(false);
    expect(meta.isLive).toBe(false);
    expect(meta.durationSec).toBe(15);
    expect(meta.segmentCount).toBe(3);
    expect(meta.height).toBe(1080);
    expect(meta.shortLabel).toBe('1080p/index.m3u8');
  });

  it('parses a Master playlist highest resolution, bandwidth, variants, and subtitles', () => {
    const master = [
      '#EXTM3U',
      '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="English",URI="en.m3u8"',
      '#EXT-X-STREAM-INF:BANDWIDTH=1200000,RESOLUTION=854x480',
      '480p.m3u8',
      '#EXT-X-STREAM-INF:BANDWIDTH=4800000,RESOLUTION=1920x1080',
      '1080p.m3u8',
    ].join('\n');

    const meta = parseHlsManifestMeta(master, 'https://video.twimg.com/ext_tw_video/123/pu/pl/master.m3u8');
    expect(meta.isMaster).toBe(true);
    expect(meta.width).toBe(1920);
    expect(meta.height).toBe(1080);
    expect(meta.bandwidthKbps).toBe(4800);
    expect(meta.variantCount).toBe(2);
    expect(meta.hasSubtitles).toBe(true);
    expect(meta.probeVariantUrl).toBe('https://video.twimg.com/ext_tw_video/123/pu/pl/480p.m3u8');
  });

  it('detects live playlists without #EXT-X-ENDLIST and formats durations cleanly', () => {
    const live = ['#EXTM3U', '#EXTINF:4.0,', 'live1.ts', '#EXTINF:4.0,', 'live2.ts'].join('\n');
    const meta = parseHlsManifestMeta(live, 'https://live.example.com/stream.m3u8');
    expect(meta.isLive).toBe(true);
    expect(formatDurationShort(15)).toBe('0:15');
    expect(formatDurationShort(84)).toBe('1:24');
    expect(formatDurationShort(3665)).toBe('1:01:05');
  });
});
