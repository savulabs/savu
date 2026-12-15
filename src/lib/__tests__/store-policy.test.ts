import { describe, expect, it } from 'vitest';
import { isStorePolicyRestrictedMediaUrl } from '../store-policy';

describe('isStorePolicyRestrictedMediaUrl', () => {
  it('blocks YouTube video/audio hosts in chrome-store flavor', () => {
    expect(isStorePolicyRestrictedMediaUrl('https://www.youtube.com/watch?v=abc', 'chrome-store')).toBe(true);
    expect(isStorePolicyRestrictedMediaUrl('https://m.youtube.com/shorts/123', 'chrome-store')).toBe(true);
    expect(isStorePolicyRestrictedMediaUrl('https://youtu.be/dQw4w9WgXcQ', 'chrome-store')).toBe(true);
    expect(isStorePolicyRestrictedMediaUrl('https://www.youtube-nocookie.com/embed/xyz', 'chrome-store')).toBe(true);
    expect(
      isStorePolicyRestrictedMediaUrl('https://rr3---sn-a5mekn7k.googlevideo.com/videoplayback?id=1', 'chrome-store'),
    ).toBe(true);
  });

  it('allows non-YouTube sites in chrome-store flavor', () => {
    expect(isStorePolicyRestrictedMediaUrl('https://www.bilibili.com/video/BV123', 'chrome-store')).toBe(false);
    expect(isStorePolicyRestrictedMediaUrl('https://vimeo.com/123456', 'chrome-store')).toBe(false);
    expect(isStorePolicyRestrictedMediaUrl('https://example.com/demo.mp4', 'chrome-store')).toBe(false);
    expect(isStorePolicyRestrictedMediaUrl('https://notyoutube.com/watch', 'chrome-store')).toBe(false);
  });

  it('does not restrict hosts in full flavor', () => {
    expect(isStorePolicyRestrictedMediaUrl('https://www.youtube.com/watch?v=abc', 'full')).toBe(false);
    expect(isStorePolicyRestrictedMediaUrl('https://rr3---sn-a5mekn7k.googlevideo.com/videoplayback', 'full')).toBe(
      false,
    );
  });
});
