import { describe, expect, it } from 'vitest';
import {
  buildSniffedCandidatesFromEntries,
  buildStreamKey,
  classifyResponse,
  extractMediaId,
  extractNormDirKey,
  type SniffedEntry,
} from '../media/media-sniffer';

function makeEntry(
  url: string,
  contentType: string,
  lastActiveAt: number,
  sizeBytes = 500_000,
  firstSeenAt = lastActiveAt,
): SniffedEntry | null {
  const c = classifyResponse(url, contentType, sizeBytes);
  if (!c) return null;
  const u = new URL(url);
  const idx = u.pathname.lastIndexOf('/');
  return {
    ...c,
    url,
    cleanKey: buildStreamKey(url),
    dirKey: `${u.origin}${idx > 0 ? u.pathname.slice(0, idx) : '/'}`,
    mediaId: extractMediaId(url) || undefined,
    normDirKey: extractNormDirKey(url) || undefined,
    firstSeenAt,
    lastActiveAt,
  };
}

describe('media-sniffer classification & grouping', () => {
  it('ignores X/Twitter fMP4 .m4s segments and prefers the Master .m3u8 playlist over sub-playlists', () => {
    const masterUrl = 'https://video.twimg.com/ext_tw_video/1899001122/pu/pl/abc123.m3u8?tag=12';
    const vidSubUrl = 'https://video.twimg.com/ext_tw_video/1899001122/pu/pl/avc1/1280x720/def456.m3u8';
    const audSubUrl = 'https://video.twimg.com/ext_tw_video/1899001122/pu/pl/mp4a/128000/ghi789.m3u8';
    const m4sVidSlice = 'https://video.twimg.com/ext_tw_video/1899001122/pu/vid/avc1/1280x720/00001.m4s';
    const m4sAudSlice = 'https://video.twimg.com/ext_tw_video/1899001122/pu/vid/mp4a/128000/00001.m4s';

    expect(classifyResponse(m4sVidSlice, 'video/iso.segment', 350_000)).toBeNull();
    expect(classifyResponse(m4sAudSlice, 'audio/mp4', 90_000)).toBeNull();

    const entries = [
      makeEntry(masterUrl, 'application/vnd.apple.mpegurl', 1000, 1200),
      makeEntry(vidSubUrl, 'application/vnd.apple.mpegurl', 2000, 1500),
      makeEntry(audSubUrl, 'application/vnd.apple.mpegurl', 2100, 900),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(entries, 'X Demo Video');
    expect(candidates).toHaveLength(1);
    expect(candidates[0].url).toBe(masterUrl);
    expect(candidates[0].format).toBe('HLS');
    expect(candidates[0].lastActiveAt).toBe(2100);
  });

  it('keeps X/Twitter muxed progressive /avc1/ MP4 as a direct MP4 (not DASH split)', () => {
    const progressiveUrl = 'https://video.twimg.com/ext_tw_video/1899001122/pu/vid/avc1/720x1280/demo.mp4';
    const entry = makeEntry(progressiveUrl, 'video/mp4', 1000, 2_400_000);
    expect(entry).not.toBeNull();
    expect(entry?.isDashSplit).toBeFalsy();

    const candidates = buildSniffedCandidatesFromEntries([entry!], 'X Clip');
    expect(candidates).toHaveLength(1);
    expect(candidates[0].format).toBe('MP4');
    expect(candidates[0].requiresMux).toBeFalsy();
  });

  it('still pairs Douyin split DASH video + audio MP4 tracks cleanly', () => {
    const vUrl = 'https://v26-web.douyinvod.com/abc/media-video-avc1.mp4';
    const aUrl = 'https://v26-web.douyinvod.com/abc/media-audio-und-mp4a.mp4';
    const entries = [
      makeEntry(vUrl, 'video/mp4', 1000, 5_000_000),
      makeEntry(aUrl, 'audio/mp4', 1050, 800_000),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(entries, 'Douyin Demo');
    expect(candidates).toHaveLength(1);
    expect(candidates[0].format).toBe('DASH');
    expect(candidates[0].requiresMux).toBe(true);
    expect(candidates[0].url).toBe(vUrl);
    expect(candidates[0].audioUrl).toBe(aUrl);
  });

  it('still pairs Bilibili full-file DASH .m4s tracks cleanly', () => {
    const vUrl = 'https://upos-sz-mirrorcos.bilivideo.com/upgcxcode/12/34/56-1-100026.m4s';
    const aUrl = 'https://upos-sz-mirrorcos.bilivideo.com/upgcxcode/12/34/56-1-30280.m4s';
    const entries = [
      makeEntry(vUrl, 'application/octet-stream', 1000, 12_000_000),
      makeEntry(aUrl, 'application/octet-stream', 1020, 1_500_000),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(entries, 'Bili Demo');
    expect(candidates).toHaveLength(1);
    expect(candidates[0].format).toBe('DASH');
    expect(candidates[0].requiresMux).toBe(true);
    expect(candidates[0].audioUrl).toBe(aUrl);
  });

  it('suppresses non-Bilibili .m4s segments when an .m3u8 exists on the same origin', () => {
    const m3u8 = 'https://cdn.example.com/hls/video1/master.m3u8';
    const weirdM4s = 'https://cdn.example.com/hls/video1/clip_alpha.m4s';
    const entries = [
      makeEntry(m3u8, 'application/vnd.apple.mpegurl', 1000, 1000),
      makeEntry(weirdM4s, 'video/mp4', 2000, 400_000),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(entries, 'Generic HLS');
    expect(candidates).toHaveLength(1);
    expect(candidates[0].format).toBe('HLS');
    expect(candidates[0].url).toBe(m3u8);
  });

  it('pairs Douyin preloaded vertical-feed videos by firstSeenAt instead of lastActiveAt (no cross-video audio swap)', () => {
    // Video A starts playing at t=1000, its small audio finishes at t=1050,
    // Video B + Audio B preload at t=5000..5050,
    // Video A continues fetching video chunks at t=6000 (making Video A.lastActiveAt closer to Audio B!).
    const vA = 'https://v26-web.douyinvod.com/a1b2c3d4e5f60718293a4b5c6d7e8f90/67580001/video/tos/cn/tos-cn-ve-15c001-alinc2/objVideoA/?mime_type=video_mp4';
    const aA = 'https://v26-web.douyinvod.com/a1b2c3d4e5f60718293a4b5c6d7e8f91/67580001/video/tos/cn/tos-cn-ve-15c001-alinc2/objAudioA/?mime_type=audio_mp4';
    const vB = 'https://v3-web.douyinvod.com/b1b2c3d4e5f60718293a4b5c6d7e8f90/67580005/video/tos/cn/tos-cn-ve-15c001-alinc2/objVideoB/?mime_type=video_mp4';
    const aB = 'https://v3-web.douyinvod.com/b1b2c3d4e5f60718293a4b5c6d7e8f91/67580005/video/tos/cn/tos-cn-ve-15c001-alinc2/objAudioB/?mime_type=audio_mp4';

    const entries = [
      makeEntry(vA, 'video/mp4', 6000, 8_000_000, 1000),
      makeEntry(aA, 'audio/mp4', 1050, 600_000, 1050),
      makeEntry(vB, 'video/mp4', 5000, 6_000_000, 5000),
      makeEntry(aB, 'audio/mp4', 5050, 500_000, 5050),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(entries, 'Douyin Feed');
    const candA = candidates.find((c) => c.url === vA);
    const candB = candidates.find((c) => c.url === vB);

    expect(candA?.audioUrl).toBe(aA);
    expect(candB?.audioUrl).toBe(aB);
  });

  it('pairs Douyin video and audio across different CDN shards and signed prefixes when sharing vid', () => {
    const vUrl =
      'https://v26-web.douyinvod.com/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/6758a001/video/tos/cn/tos-cn-ve-15c001-alinc2/media-video-avc1.mp4?vid=dy_clip_42';
    const aUrl =
      'https://v3-web.douyinvod.com/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/6758a099/video/tos/cn/tos-cn-ve-15c001-alinc2/media-audio-und-mp4a.mp4?vid=dy_clip_42';

    const entries = [
      makeEntry(vUrl, 'video/mp4', 1000, 4_000_000, 1000),
      makeEntry(aUrl, 'audio/mp4', 12_000, 400_000, 12_000),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(entries, 'Cross Shard');
    expect(candidates).toHaveLength(1);
    expect(candidates[0].url).toBe(vUrl);
    expect(candidates[0].audioUrl).toBe(aUrl);
  });

  it('does not misclassify a progressive /video/tos/cn/ MP4 as split DASH or steal another video audio', () => {
    const progA =
      'https://v26-web.douyinvod.com/11111111111111111111111111111111/67580001/video/tos/cn/tos-cn-ve-15c001-alinc2/progClipA/?mime_type=video_mp4';
    const vB =
      'https://v26-web.douyinvod.com/22222222222222222222222222222222/67580009/video/tos/cn/tos-cn-ve-15c001-alinc2/clipB/media-video-avc1.mp4';
    const aB =
      'https://v26-web.douyinvod.com/22222222222222222222222222222222/67580009/video/tos/cn/tos-cn-ve-15c001-alinc2/clipB/media-audio-und-mp4a.mp4';

    const entries = [
      makeEntry(progA, 'video/mp4', 1000, 5_000_000, 1000),
      makeEntry(vB, 'video/mp4', 9000, 5_000_000, 9000),
      makeEntry(aB, 'audio/mp4', 9050, 500_000, 9050),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(entries, 'Mixed Feed');
    const candA = candidates.find((c) => c.url === progA);
    const candB = candidates.find((c) => c.url === vB);

    expect(candA?.format).toBe('MP4');
    expect(candA?.requiresMux).toBeFalsy();
    expect(candA?.audioUrl).toBeUndefined();
    expect(candB?.format).toBe('DASH');
    expect(candB?.audioUrl).toBe(aB);
  });

  it('prevents buildStreamKey collision when distinct videos share the same DASH pathname with different vid params', () => {
    const k1a = buildStreamKey('https://cdn.example.com/stream/media-video-avc1.mp4?vid=111&range=0-1023');
    const k1b = buildStreamKey('https://cdn.example.com/stream/media-video-avc1.mp4?vid=111&range=1024-2047');
    const k2 = buildStreamKey('https://cdn.example.com/stream/media-video-avc1.mp4?vid=222&range=0-1023');

    expect(k1a).toBe(k1b);
    expect(k1a).not.toBe(k2);
  });

  it('enforces 1-to-1 temporal pairing and never steals a distant audio track for an orphan DASH video', () => {
    const v1 = 'https://v26-web.douyinvod.com/clip1/media-video-avc1.mp4';
    const a1 = 'https://v26-web.douyinvod.com/clip1/media-audio-und-mp4a.mp4';
    const orphanV2 = 'https://v26-web.douyinvod.com/clip2/media-video-avc1.mp4';

    const entries = [
      makeEntry(v1, 'video/mp4', 1000, 4_000_000, 1000),
      makeEntry(a1, 'audio/mp4', 1030, 400_000, 1030),
      makeEntry(orphanV2, 'video/mp4', 20_000, 4_000_000, 20_000),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(entries, 'Orphan Test');
    const cand1 = candidates.find((c) => c.url === v1);
    const cand2 = candidates.find((c) => c.url === orphanV2);

    expect(cand1?.audioUrl).toBe(a1);
    expect(cand2?.audioUrl).toBeUndefined();
  });

  it('pairs Douyin media-video-hvc1 and media-audio-und-mp4a across distinct TOS object hashes and ByteDance CDN hosts', () => {
    const vUrl =
      'https://v26-web.douyinvod.com/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/6758b001/video/tos/cn/tos-cn-ve-15/oA1111VideoHash/media-video-hvc1';
    const aUrl =
      'https://v9-web.zjcdn.com/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/6758b001/video/tos/cn/tos-cn-ve-15/oB2222AudioHash/media-audio-und-mp4a';

    const entries = [
      makeEntry(vUrl, 'video/mp4', 1000, 214_000_000, 1000),
      makeEntry(aUrl, 'audio/mp4', 1120, 22_000_000, 1120),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(
      entries,
      '第11集：黑夜版100人躲猫猫！奖金10万元！ - 抖音',
    );
    expect(candidates).toHaveLength(1);
    expect(candidates[0].url).toBe(vUrl);
    expect(candidates[0].audioUrl).toBe(aUrl);
    expect(candidates[0].filename).toBe('第11集：黑夜版100人躲猫猫！奖金10万元！.mp4');
  });

  it('rescues audio pairing on Douyin ABR quality switch (540P -> 720P sharing the same active audio stream)', () => {
    const v540 =
      'https://v26-web.douyinvod.com/11111111111111111111111111111111/6758c001/video/tos/cn/tos-cn-ve-15/oA540Hash/media-video-hvc1';
    const v720 =
      'https://v26-web.douyinvod.com/22222222222222222222222222222222/6758c009/video/tos/cn/tos-cn-ve-15/oA720Hash/media-video-hvc1';
    const aTrack =
      'https://v3-web.douyinvod.com/33333333333333333333333333333333/6758c001/video/tos/cn/tos-cn-ve-15/oBAudioHash/media-audio-und-mp4a';

    const entries = [
      // 540P + audio start at t=1000
      makeEntry(v540, 'video/mp4', 1200, 39_000_000, 1000),
      // Audio keeps fetching chunks alongside 720P at t=8100
      makeEntry(aTrack, 'audio/mp4', 8100, 22_000_000, 1050),
      // Player upgrades to 720P at t=8000 (firstSeenAt gap > 4s, but co-active with audio!)
      makeEntry(v720, 'video/mp4', 8200, 214_000_000, 8000),
    ].filter((e): e is SniffedEntry => Boolean(e));

    const candidates = buildSniffedCandidatesFromEntries(entries, '长视频测试 - 抖音');
    const c720 = candidates.find((c) => c.url === v720);
    expect(c720?.audioUrl).toBe(aTrack);
  });
});
