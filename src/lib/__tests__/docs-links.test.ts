import { describe, expect, it } from 'vitest';
import { getCloudDocUrl, getDocLink, getNasDocUrl, SAVU_DOCS_BASE_URL } from '../docs-links';
import { SUPPORTED_LOCALES } from '../i18n';

describe('docs-links', () => {
  it('generates locale-aware doc URLs for all 6 supported locales', () => {
    expect(getDocLink('docs', 'zh-CN')).toBe(SAVU_DOCS_BASE_URL);
    expect(getDocLink('docs', 'zh-TW')).toBe(`${SAVU_DOCS_BASE_URL}zh-tw/`);
    expect(getDocLink('docs', 'en')).toBe(`${SAVU_DOCS_BASE_URL}en/`);
    expect(getDocLink('docs', 'ja')).toBe(`${SAVU_DOCS_BASE_URL}ja/`);
    expect(getDocLink('docs', 'ko')).toBe(`${SAVU_DOCS_BASE_URL}ko/`);
    expect(getDocLink('docs', 'de')).toBe(`${SAVU_DOCS_BASE_URL}de/`);
  });

  it('maps NAS and Cloud brands cleanly across all locales', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(getNasDocUrl('ugreen', locale)).toMatch(/\/nas\/ugreen$/);
      expect(getNasDocUrl('fnos', locale)).toMatch(/\/nas\/fnos$/);
      expect(getNasDocUrl('synology', locale)).toMatch(/\/nas\/synology$/);
      expect(getNasDocUrl('zspace', locale)).toMatch(/\/nas\/zspace$/);
      expect(getNasDocUrl('custom', locale)).toMatch(/\/nas\/webdav$/);

      expect(getCloudDocUrl('onedrive', locale)).toMatch(/\/cloud\/onedrive$/);
      expect(getCloudDocUrl('dropbox', locale)).toMatch(/\/cloud\/dropbox$/);
      expect(getCloudDocUrl('googledrive', locale)).toMatch(/\/cloud\/google-drive$/);
      expect(getCloudDocUrl('baidu', locale)).toMatch(/\/cloud\/baidu$/);
    }
  });
});
