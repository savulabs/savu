import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import DocVideo from './DocVideo.vue';
import './custom.css';

type SavuLocale = 'zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko' | 'de';

const DOC_PREFIX_BY_LOCALE: Record<SavuLocale, string> = {
  'zh-CN': '',
  'zh-TW': 'zh-tw/',
  en: 'en/',
  ja: 'ja/',
  ko: 'ko/',
  de: 'de/',
};

const NON_ROOT_PREFIXES: Array<{ prefix: string; locale: SavuLocale }> = [
  { prefix: 'zh-tw/', locale: 'zh-TW' },
  { prefix: 'en/', locale: 'en' },
  { prefix: 'ja/', locale: 'ja' },
  { prefix: 'ko/', locale: 'ko' },
  { prefix: 'de/', locale: 'de' },
];

const BOT_UA_RE =
  /bot|crawler|spider|slurp|bingpreview|duckduckbot|baiduspider|yandex|facebookexternalhit|twitterbot/i;

function normalizeLocale(raw: string | null | undefined): SavuLocale | null {
  if (!raw) return null;
  const clean = String(raw).trim().toLowerCase().replace(/_/g, '-');
  if (clean === 'zh' || clean === 'zh-cn' || clean === 'zh-hans' || clean === 'zh-sg') return 'zh-CN';
  if (clean === 'zh-tw' || clean === 'zh-hk' || clean === 'zh-mo' || clean === 'zh-hant') return 'zh-TW';
  if (clean === 'en' || clean.startsWith('en-')) return 'en';
  if (clean === 'ja' || clean.startsWith('ja-')) return 'ja';
  if (clean === 'ko' || clean.startsWith('ko-')) return 'ko';
  if (clean === 'de' || clean.startsWith('de-')) return 'de';
  return null;
}

function getRelativeDocPath(pathname: string): string {
  const clean = pathname.replace(/^\/docs\/?/, '');
  return clean;
}

function detectDocLocale(pathname: string): SavuLocale {
  const rel = getRelativeDocPath(pathname);
  for (const item of NON_ROOT_PREFIXES) {
    if (rel === item.prefix.slice(0, -1) || rel.startsWith(item.prefix)) {
      return item.locale;
    }
  }
  return 'zh-CN';
}

function stripDocLocalePrefix(pathname: string): string {
  const rel = getRelativeDocPath(pathname);
  for (const item of NON_ROOT_PREFIXES) {
    if (rel === item.prefix.slice(0, -1)) return '';
    if (rel.startsWith(item.prefix)) return rel.slice(item.prefix.length);
  }
  return rel;
}

function buildDocPathForLocale(pathname: string, target: SavuLocale): string {
  const slug = stripDocLocalePrefix(pathname);
  return `/docs/${DOC_PREFIX_BY_LOCALE[target]}${slug}`;
}

function saveSharedLang(locale: SavuLocale): void {
  try {
    window.localStorage.setItem('savu_lang', locale);
  } catch {
    // ignore storage access errors
  }
}

function readSharedLang(): SavuLocale | null {
  try {
    return normalizeLocale(window.localStorage.getItem('savu_lang'));
  } catch {
    return null;
  }
}

export default {
  extends: DefaultTheme,
  enhanceApp({ app, router }) {
    app.component('DocVideo', DocVideo);

    if (typeof window === 'undefined') return;
    if (BOT_UA_RE.test(window.navigator.userAgent || '')) return;

    const currentPath = window.location.pathname;
    const currentLocale = detectDocLocale(currentPath);
    const saved = readSharedLang();

    // If visitor opens bare /docs/ root (not arriving from another /docs/ page) while their
    // website preference is a non-zh-CN language, forward straight to their matching docs locale.
    const isBareDocsRoot = currentPath === '/docs' || currentPath === '/docs/';
    let cameFromDocs = false;
    try {
      if (document.referrer) {
        const refUrl = new URL(document.referrer);
        cameFromDocs =
          refUrl.origin === window.location.origin && /^\/docs(?:\/|$)/.test(refUrl.pathname);
      }
    } catch {
      // ignore invalid referrer
    }

    if (isBareDocsRoot && !cameFromDocs && saved && saved !== 'zh-CN') {
      const target = buildDocPathForLocale(currentPath, saved) + (window.location.hash || '');
      window.location.replace(target);
      return;
    }

    // Keep shared language preference in sync with the active docs locale so returning to Website
    // (especially English `/` from `/docs/en/`) never bounces back to the previous language.
    saveSharedLang(currentLocale);

    // Immediately record language choice when clicking VitePress's language dropdown
    document.addEventListener(
      'click',
      (e) => {
        const anchor = (e.target as HTMLElement | null)?.closest?.('a[href]') as
          | HTMLAnchorElement
          | null;
        if (!anchor) return;
        const inLangMenu = Boolean(
          anchor.closest('.VPNavBarTranslations, .VPNavScreenTranslations'),
        );
        if (!inLangMenu) return;
        try {
          const url = new URL(anchor.href, window.location.origin);
          if (url.origin === window.location.origin && url.pathname.startsWith('/docs')) {
            saveSharedLang(detectDocLocale(url.pathname));
          }
        } catch {
          // ignore
        }
      },
      true,
    );

    // Sync shared language on every client-side VitePress route navigation
    const prevAfterRouteChange = router.onAfterRouteChange;
    router.onAfterRouteChange = (to: string) => {
      try {
        const url = new URL(to, window.location.origin);
        saveSharedLang(detectDocLocale(url.pathname));
      } catch {
        saveSharedLang(detectDocLocale(window.location.pathname));
      }
      prevAfterRouteChange?.(to);
    };

    // Sync live if user switches language on the Website tab or via Browser Back (bfcache)
    const syncToSavedLang = () => {
      const next = readSharedLang();
      if (!next) return;
      const active = detectDocLocale(window.location.pathname);
      if (next !== active) {
        const target = buildDocPathForLocale(window.location.pathname, next) + (window.location.hash || '');
        router.go(target);
      }
    };

    window.addEventListener('storage', (e) => {
      if (e.key === 'savu_lang') syncToSavedLang();
    });

    window.addEventListener('pageshow', (e) => {
      if (e.persisted) syncToSavedLang();
    });
  },
} satisfies Theme;
