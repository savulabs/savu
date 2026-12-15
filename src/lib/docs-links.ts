import { getCloudProvider, type SupportedCloudBrand } from './cloud/registry';
import type { NasBrand, ResolvedLocale } from './types';

export const SAVU_WEBSITE_URL = 'https://savu.top/';
export const SAVU_DOCS_BASE_URL = 'https://savu.top/docs/';

const DOCS_LOCALE_PREFIX: Record<ResolvedLocale, string> = {
  'zh-CN': '',
  'zh-TW': 'zh-tw/',
  en: 'en/',
  ja: 'ja/',
  ko: 'ko/',
  de: 'de/',
};

function docsUrl(path: string, locale: ResolvedLocale = 'zh-CN'): string {
  const prefix = DOCS_LOCALE_PREFIX[locale] ?? 'en/';
  const clean = path.replace(/^\/+/, '');
  return `${SAVU_DOCS_BASE_URL}${prefix}${clean}`;
}

export function getDocLink(
  page: 'home' | 'docs' | 'nas' | 'cloud',
  locale: ResolvedLocale = 'zh-CN',
): string {
  switch (page) {
    case 'home':
      return SAVU_WEBSITE_URL;
    case 'docs':
      return docsUrl('', locale);
    case 'nas':
      return docsUrl('nas/', locale);
    case 'cloud':
      return docsUrl('cloud/', locale);
  }
}

export function getNasDocUrl(brand: NasBrand, locale: ResolvedLocale = 'zh-CN'): string {
  return docsUrl(`nas/${brand === 'custom' ? 'webdav' : brand}`, locale);
}

export function getCloudDocUrl(
  brand: SupportedCloudBrand,
  locale: ResolvedLocale = 'zh-CN',
): string {
  const slug = getCloudProvider(brand)?.docSlug ?? brand;
  return docsUrl(`cloud/${slug}`, locale);
}
