import { describe, expect, it } from 'vitest';
import {
  applyAutoSubdir,
  applyConvertExtension,
  formatBytes,
  inferFilenameFromUrl,
  inferFormatFromUrl,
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
});
