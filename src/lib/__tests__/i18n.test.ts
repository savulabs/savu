import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LOCALE_NATIVE_LABELS,
  SUPPORTED_LOCALES,
  getCloudPresetLocalized,
  getNasPresetLocalized,
  getStorageDisplayName,
  resolveLocale,
  setActiveRuntimeLocale,
  t,
  tr,
} from '../i18n';
import { DE } from '../i18n/locales/de';
import { EN } from '../i18n/locales/en';
import { JA } from '../i18n/locales/ja';
import { KO } from '../i18n/locales/ko';
import { ZH_CN, type MessageKey } from '../i18n/locales/zh-CN';
import { ZH_TW } from '../i18n/locales/zh-TW';
import type { CloudBrand, NasBrand, ResolvedLocale } from '../types';

const ALL_DICTS: Record<ResolvedLocale, Record<MessageKey, string>> = {
  'zh-CN': ZH_CN,
  'zh-TW': ZH_TW,
  en: EN,
  ja: JA,
  ko: KO,
  de: DE,
};

function extractPlaceholders(str: string): string[] {
  return [...str.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort();
}

describe('i18n dictionaries & helpers', () => {
  const baseKeys = Object.keys(ZH_CN) as MessageKey[];

  it('has 100% key and placeholder parity across all 6 locales', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const dict = ALL_DICTS[locale];
      expect(Object.keys(dict).length, `${locale} key count`).toBe(baseKeys.length);

      for (const key of baseKeys) {
        const value = dict[key];
        expect(typeof value, `${locale}.${key} type`).toBe('string');
        expect(value.trim().length, `${locale}.${key} non-empty`).toBeGreaterThan(0);

        const expectedPh = extractPlaceholders(ZH_CN[key]);
        const actualPh = extractPlaceholders(value);
        expect(actualPh, `${locale}.${key} placeholders`).toEqual(expectedPh);
      }
    }
  });

  it('interpolates parameters cleanly via t() and tr()', () => {
    expect(t('en', 'collect.found', { count: 12 })).toBe('12 found');
    expect(t('zh-CN', 'collect.found', { count: 12 })).toBe('发现 12 项');
    setActiveRuntimeLocale('de');
    expect(tr('rt.webdavAuthFailed', { status: 401 })).toContain('401');
    setActiveRuntimeLocale('en');
  });

  it('resolves explicit locale overrides and provides native labels', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(resolveLocale(locale)).toBe(locale);
      expect(LOCALE_NATIVE_LABELS[locale].length).toBeGreaterThan(0);
    }
  });

  it('localizes default local storage name and all NAS / Cloud presets', () => {
    const localProfile = { id: 'local-downloads', name: '本地电脑', kind: 'local' as const };
    expect(getStorageDisplayName(localProfile, 'en')).toBe('Local Computer');
    expect(getStorageDisplayName(localProfile, 'ja')).toBe(JA['common.localComputer']);
    expect(getStorageDisplayName({ id: 'nas-1', name: 'My NAS', kind: 'webdav' }, 'en')).toBe('My NAS');

    const nasBrands: NasBrand[] = ['ugreen', 'fnos', 'synology', 'zspace', 'custom'];
    const cloudBrands: CloudBrand[] = ['onedrive', 'dropbox', 'googledrive', 'baidu', '115'];
    for (const locale of SUPPORTED_LOCALES) {
      for (const b of nasBrands) {
        const meta = getNasPresetLocalized(b, locale);
        expect(meta.name.length).toBeGreaterThan(0);
        expect(meta.guide.length).toBeGreaterThan(0);
      }
      for (const b of cloudBrands) {
        const meta = getCloudPresetLocalized(b, locale);
        expect(meta.name.length).toBeGreaterThan(0);
        expect(meta.subtitle.length).toBeGreaterThan(0);
      }
    }
  });

  it('keeps Chrome/Edge manifest _locales within store character limits', () => {
    const manifestLocales = ['en', 'zh_CN', 'zh_TW', 'ja', 'ko', 'de'];
    for (const locale of manifestLocales) {
      const filePath = resolve(process.cwd(), 'public/_locales', locale, 'messages.json');
      const messages = JSON.parse(readFileSync(filePath, 'utf-8')) as Record<string, { message: string }>;
      expect(messages.extName?.message.length, `${locale}.extName <= 45`).toBeLessThanOrEqual(45);
      expect(messages.extDescription?.message.length, `${locale}.extDescription <= 132`).toBeLessThanOrEqual(132);
    }
  });
});
