import { describe, expect, it } from 'vitest';
import {
  applyAutoSubdir,
  applyConvertExtension,
  cleanMediaTitleHint,
  extractShortSiteName,
  formatBytes,
  formatMediaFilename,
  inferFilenameFromUrl,
  inferFormatFromUrl,
  isGenericMediaFilename,
  isGenericSiteTitle,
  isIgnoredRemoteEntry,
  isPreviewableImageFile,
  normalizeMediaUrl,
  sanitizeFilename,
} from '../filename';
import { setActiveRuntimeLocale } from '../i18n';

describe('filename & path helpers', () => {
  it('sanitizes unsafe path characters and trims whitespace', () => {
    expect(sanitizeFilename('  hello/world:2026*?.png  ')).toBe('hello_world_2026__.png');
    expect(sanitizeFilename('')).toBe('savu_file');
  });

  it('normalizes URLs by removing tracking params and hash while preserving media params', () => {
    const raw = 'https://cdn.example.com/photo.jpg?id=42&utm_source=x&fbclid=abc#section';
    expect(normalizeMediaUrl(raw)).toBe('https://cdn.example.com/photo.jpg?id=42');
  });

  it('infers format and filename from URLs cleanly and prefers title hint over generic DASH track names', () => {
    expect(inferFormatFromUrl('https://cdn.example.com/hero.webp?w=1200', 'image')).toBe('webp');
    expect(inferFormatFromUrl('https://cdn.example.com/stream/index.m3u8', 'video')).toBe('m3u8');
    expect(inferFilenameFromUrl('https://cdn.example.com/assets/banner_4k.png', 'image')).toBe('banner_4k.png');
    expect(
      inferFilenameFromUrl(
        'https://v26-web.douyinvod.com/abc/media-video-hvc1',
        'video',
        '第11集：黑夜版100人躲猫猫！ - 抖音',
      ),
    ).toBe('第11集：黑夜版100人躲猫猫！.mp4');
  });

  it('converts WebP/AVIF extensions to PNG/JPG while keeping animated GIFs untouched', () => {
    expect(applyConvertExtension('hero.webp', 'WEBP', 'png')).toBe('hero.png');
    expect(applyConvertExtension('hero.avif', 'AVIF', 'jpeg')).toBe('hero.jpg');
    expect(applyConvertExtension('anim.gif', 'GIF', 'png')).toBe('anim.gif');
    expect(applyConvertExtension('hero.webp', 'WEBP', 'original')).toBe('hero.webp');
  });

  it('applies auto subfolder rules cleanly for local and remote targets', () => {
    const ym = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    expect(applyAutoSubdir('/Savu', 'none', 'pinterest.com', 'webdav')).toBe('/Savu');
    expect(applyAutoSubdir('/Savu', 'host', 'pinterest.com', 'webdav')).toBe('/Savu/pinterest.com');
    expect(applyAutoSubdir('/Savu', 'ym', 'pinterest.com', 'webdav')).toBe(`/Savu/${ym}`);
    expect(applyAutoSubdir('/Savu', 'ym_host', 'pinterest.com', 'webdav')).toBe(`/Savu/${ym}/pinterest.com`);
    expect(applyAutoSubdir('Savu', 'host', 'example.com', 'local')).toBe('Savu/example.com');
  });

  it('formats byte sizes and localizes unknown size', () => {
    setActiveRuntimeLocale('en');
    expect(formatBytes(0)).toBe('Unknown size');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(12 * 1024 * 1024)).toBe('12 MB');
  });

  it('identifies OS and NAS system junk entries to ignore in file browsers', () => {
    expect(isIgnoredRemoteEntry('.DS_Store')).toBe(true);
    expect(isIgnoredRemoteEntry('._.DS_Store')).toBe(true);
    expect(isIgnoredRemoteEntry('._photo.png')).toBe(true);
    expect(isIgnoredRemoteEntry('#recycle')).toBe(true);
    expect(isIgnoredRemoteEntry('@eaDir')).toBe(true);
    expect(isIgnoredRemoteEntry('Thumbs.db')).toBe(true);
    expect(isIgnoredRemoteEntry('desktop.ini')).toBe(true);
    expect(isIgnoredRemoteEntry('vacation_photo.jpg')).toBe(false);
    expect(isIgnoredRemoteEntry('webDav test')).toBe(false);
  });

  it('detects previewable image files by extension or MIME type', () => {
    expect(isPreviewableImageFile('hero.png')).toBe(true);
    expect(isPreviewableImageFile('banner.WEBP')).toBe(true);
    expect(isPreviewableImageFile('photo.avif')).toBe(true);
    expect(isPreviewableImageFile('clip.mp4')).toBe(false);
    expect(isPreviewableImageFile('raw_blob', 'image/jpeg')).toBe(true);
    expect(isPreviewableImageFile('doc.pdf', 'application/pdf')).toBe(false);
  });

  it('infers formats from query params and Xiaohongshu CDN style suffixes', () => {
    expect(inferFormatFromUrl('https://pbs.twimg.com/media/GabcDefXcAA1234?format=jpg&name=large', 'image')).toBe('jpg');
    expect(
      inferFormatFromUrl(
        'https://sns-webpic-qc.xhscdn.com/20261218/1040g00831abc123def456!nd_dft_wlteh_webp_3',
        'image',
      ),
    ).toBe('webp');
  });

  it('detects opaque CDN IDs and generic homepage titles while keeping readable filenames', () => {
    expect(isGenericMediaFilename('01e7f9a2b3c4d5e601037003940c7a5f_259.mp4')).toBe(true);
    expect(isGenericMediaFilename('1040g00831abc123def456!nd_dft_wlteh_webp_3')).toBe(true);
    expect(isGenericMediaFilename('GabcDefXcAA1234.jpg')).toBe(true);
    expect(isGenericMediaFilename('550e8400-e29b-41d4-a716-446655440000.png')).toBe(true);
    expect(isGenericMediaFilename('macbook-pro-hero.png')).toBe(false);
    expect(isGenericMediaFilename('秋季书桌改造.mp4')).toBe(false);

    expect(isGenericSiteTitle('小红书 - 你的生活兴趣社区')).toBe(true);
    expect(isGenericSiteTitle('抖音-记录美好生活')).toBe(true);
    expect(isGenericSiteTitle('首页 / X')).toBe(true);
    expect(isGenericSiteTitle('秋季极简书桌改造 - 小红书')).toBe(false);
  });

  it('strips #hashtags cleanly and preserves words when caption has only hashtags', () => {
    expect(
      cleanMediaTitleHint('第11集：黑夜版100人躲猫猫！ #影视飓风 #躲猫猫 #搞笑 #抖音精选app'),
    ).toBe('第11集：黑夜版100人躲猫猫！');
    expect(
      cleanMediaTitleHint('秋季极简书桌改造 #极简书桌[话题]# #好物分享[话题]#'),
    ).toBe('秋季极简书桌改造');
    expect(cleanMediaTitleHint('#极简书桌[话题]# #好物分享[话题]#')).toBe('极简书桌 好物分享');
    expect(
      cleanMediaTitleHint('秋季极简书桌改造 #极简 #桌面', { stripHashtags: false }),
    ).toBe('秋季极简书桌改造 #极简 #桌面');
  });

  it('formats filenames across all presets and custom templates with separator collapse', () => {
    const fixedNow = new Date(2026, 11, 18, 14, 25, 8);
    const baseCtx = {
      url: 'https://sns-video-bd.xhscdn.com/stream/01e7f9a2b3c4d5e601037003940c7a5f_259.mp4',
      kind: 'video' as const,
      ext: 'mp4',
      titleHint: '秋季极简书桌改造 #极简 #好物',
      authorHint: '木木',
      pageUrl: 'https://www.xiaohongshu.com/explore/67890',
      resolution: '1080P',
      now: fixedNow,
    };

    expect(extractShortSiteName(baseCtx.pageUrl)).toBe('xiaohongshu');
    expect(formatMediaFilename(baseCtx, { filenameRule: 'smart_title' })).toBe('秋季极简书桌改造.mp4');
    expect(formatMediaFilename(baseCtx, { filenameRule: 'date_title' })).toBe(
      '2026-12-18_秋季极简书桌改造.mp4',
    );
    expect(formatMediaFilename(baseCtx, { filenameRule: 'site_title' })).toBe(
      'xiaohongshu_秋季极简书桌改造.mp4',
    );
    expect(formatMediaFilename(baseCtx, { filenameRule: 'date_author_title' })).toBe(
      '2026-12-18_木木_秋季极简书桌改造.mp4',
    );
    expect(formatMediaFilename(baseCtx, { filenameRule: 'original' })).toBe(
      '01e7f9a2b3c4d5e601037003940c7a5f_259.mp4',
    );
    expect(
      formatMediaFilename(
        { ...baseCtx, authorHint: '', batchIndex: 2 },
        { filenameRule: 'custom', customFilenameTemplate: '{date}_{author}_{title}_{res}_{index}' },
      ),
    ).toBe('2026-12-18_秋季极简书桌改造_1080P_02.mp4');
    // Fallback when page title is generic Xiaohongshu homepage title and URL is opaque
    expect(
      formatMediaFilename(
        {
          url: baseCtx.url,
          kind: 'video',
          ext: 'mp4',
          pageUrl: baseCtx.pageUrl,
          pageTitle: '小红书 - 你的生活兴趣社区',
          now: fixedNow,
        },
        { filenameRule: 'smart_title' },
      ),
    ).toBe('xiaohongshu_2026-12-18_142508.mp4');
  });

  it('strips Wallhaven purity+resolution prefixes and truncates English titles on word boundaries', () => {
    expect(
      cleanMediaTitleHint(
        'General 7000x3960 tulips field nature landscape sunrise clouds flowers sky',
      ),
    ).toBe('tulips field nature landscape sunrise clouds flowers');
    expect(
      cleanMediaTitleHint(
        'Minimalist landscape photography mountain sunrise reflection lake morning',
        { maxLength: 45 },
      ),
    ).toBe('Minimalist landscape photography mountain');
  });
});
