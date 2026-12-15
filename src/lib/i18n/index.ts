import type {
  CloudBrand,
  LanguagePreference,
  NasBrand,
  ResolvedLocale,
  StorageProfile,
} from '../types';
import { DE } from './locales/de';
import { EN } from './locales/en';
import { JA } from './locales/ja';
import { KO } from './locales/ko';
import { ZH_CN, type MessageKey } from './locales/zh-CN';
import { ZH_TW } from './locales/zh-TW';

export type { MessageKey };

export const SUPPORTED_LOCALES: readonly ResolvedLocale[] = [
  'zh-CN',
  'zh-TW',
  'en',
  'ja',
  'ko',
  'de',
] as const;

export const LOCALE_NATIVE_LABELS: Record<ResolvedLocale, string> = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
  de: 'Deutsch',
};

const DICTIONARIES: Record<ResolvedLocale, Record<MessageKey, string>> = {
  'zh-CN': ZH_CN,
  'zh-TW': ZH_TW,
  en: EN,
  ja: JA,
  ko: KO,
  de: DE,
};

const DEFAULT_LOCAL_NAMES = new Set(
  Object.values(DICTIONARIES).map((dict) => dict['common.localComputer']),
);

export function detectBrowserLocale(): ResolvedLocale {
  let lang = '';
  try {
    lang = chrome.i18n?.getUILanguage?.() || '';
  } catch {
    // ignore outside extension context
  }
  if (!lang && typeof navigator !== 'undefined') {
    lang = navigator.language || '';
  }
  const norm = lang.trim().toLowerCase().replace(/_/g, '-');
  if (/^zh-(tw|hk|mo|hant)\b/.test(norm)) return 'zh-TW';
  if (/^zh\b/.test(norm)) return 'zh-CN';
  if (/^ja\b/.test(norm)) return 'ja';
  if (/^ko\b/.test(norm)) return 'ko';
  if (/^de\b/.test(norm)) return 'de';
  return 'en';
}

export function resolveLocale(pref?: LanguagePreference): ResolvedLocale {
  if (pref && pref !== 'auto' && pref in DICTIONARIES) {
    return pref as ResolvedLocale;
  }
  return detectBrowserLocale();
}

let activeRuntimeLocale: ResolvedLocale = detectBrowserLocale();

export function setActiveRuntimeLocale(locale: ResolvedLocale): void {
  activeRuntimeLocale = locale;
}

export function getActiveRuntimeLocale(): ResolvedLocale {
  return activeRuntimeLocale;
}

export function tr(key: MessageKey, params?: Record<string, string | number>): string {
  return t(activeRuntimeLocale, key, params);
}

export function t(
  locale: ResolvedLocale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const dict = DICTIONARIES[locale] ?? EN;
  let text: string = dict[key] ?? EN[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

export function getStorageDisplayName(
  storage: Pick<StorageProfile, 'id' | 'name' | 'kind'>,
  locale: ResolvedLocale,
): string {
  if (storage.id === 'local-downloads' && DEFAULT_LOCAL_NAMES.has(storage.name)) {
    return t(locale, 'common.localComputer');
  }
  return storage.name;
}

export function getNasPresetLocalized(
  brand: NasBrand,
  locale: ResolvedLocale,
): { name: string; guide: string } {
  return {
    name: t(locale, `preset.nas.${brand}.name` as MessageKey),
    guide: t(locale, `preset.nas.${brand}.guide` as MessageKey),
  };
}

export function getCloudPresetLocalized(
  brand: CloudBrand,
  locale: ResolvedLocale,
): { name: string; subtitle: string } {
  return {
    name: t(locale, `preset.cloud.${brand}.name` as MessageKey),
    subtitle: t(locale, `preset.cloud.${brand}.subtitle` as MessageKey),
  };
}
