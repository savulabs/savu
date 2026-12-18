import { defineConfig } from 'vitepress';
import { docsSidebar } from './navigation.mts';

const SITE_ORIGIN = 'https://savu.top';
const DOC_LOCALES = [
  { prefix: '', hreflang: 'zh-Hans' },
  { prefix: 'zh-tw/', hreflang: 'zh-Hant' },
  { prefix: 'en/', hreflang: 'en' },
  { prefix: 'ja/', hreflang: 'ja' },
  { prefix: 'ko/', hreflang: 'ko' },
  { prefix: 'de/', hreflang: 'de' },
] as const;

function toCleanDocRoute(relativePath: string): string {
  const clean = relativePath
    .replace(/\\/g, '/')
    .replace(/(^|\/)index\.md$/, '$1')
    .replace(/\.md$/, '');
  return clean;
}

export default defineConfig({
  title: 'Savu Docs',
  description:
    'Install Savu and connect UGREEN UGOS Pro, fnOS, Synology DSM, ZSpace, WebDAV, OneDrive, Dropbox, and Google Drive.',
  base: '/docs/',
  outDir: '../dist/docs',
  cleanUrls: true,
  appearance: 'dark',
  lastUpdated: false,
  markdown: { image: { lazyLoading: true } },
  transformHead({ pageData, siteConfig }) {
    if (pageData.isNotFound) return [];
    const route = toCleanDocRoute(pageData.relativePath);
    const canonical = `${SITE_ORIGIN}/docs/${route}`;
    const pageTitle = pageData.title
      ? `${pageData.title} | ${siteConfig.site.title}`
      : siteConfig.site.title;
    const pageDesc = pageData.description || siteConfig.site.description;

    // Strip any locale prefix to compute sibling localized routes for hreflang
    let baseSlug = route;
    let isChineseDoc = true;
    for (const loc of DOC_LOCALES) {
      if (loc.prefix && route.startsWith(loc.prefix)) {
        baseSlug = route.slice(loc.prefix.length);
        isChineseDoc = loc.prefix === 'zh-tw/';
        break;
      }
    }
    const ogImg = isChineseDoc
      ? `${SITE_ORIGIN}/og-image-zh.png`
      : `${SITE_ORIGIN}/og-image.png`;

    const head: Array<[string, Record<string, string>]> = [
      ['link', { rel: 'canonical', href: canonical }],
      ['meta', { property: 'og:url', content: canonical }],
      ['meta', { property: 'og:title', content: pageTitle }],
      ['meta', { property: 'og:description', content: pageDesc }],
      ['meta', { property: 'og:image', content: ogImg }],
      ['meta', { name: 'twitter:title', content: pageTitle }],
      ['meta', { name: 'twitter:description', content: pageDesc }],
      ['meta', { name: 'twitter:image', content: ogImg }],
    ];

    for (const loc of DOC_LOCALES) {
      head.push([
        'link',
        {
          rel: 'alternate',
          hreflang: loc.hreflang,
          href: `${SITE_ORIGIN}/docs/${loc.prefix}${baseSlug}`,
        },
      ]);
    }
    head.push([
      'link',
      {
        rel: 'alternate',
        hreflang: 'x-default',
        href: `${SITE_ORIGIN}/docs/en/${baseSlug}`,
      },
    ]);
    return head;
  },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/docs/logo.svg' }],
    ['link', { rel: 'apple-touch-icon', href: '/icon-128.png' }],
    ['meta', { name: 'robots', content: 'index, follow' }],
    ['meta', { name: 'theme-color', content: '#08120e' }],
    ['meta', { property: 'og:type', content: 'article' }],
    ['meta', { property: 'og:site_name', content: 'Savu Docs' }],
    ['meta', { property: 'og:image:width', content: '1280' }],
    ['meta', { property: 'og:image:height', content: '640' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    [
      'script',
      {},
      'window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };',
    ],
    ['script', { defer: '', src: '/_vercel/insights/script.js' }],
  ],

  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'Savu Docs',
    search: {
      provider: 'local',
      options: {
        miniSearch: {
          options: {
            tokenize(text) {
              if (typeof Intl.Segmenter === 'function') {
                if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) {
                  const words = new Intl.Segmenter('ja', { granularity: 'word' }).segment(text);
                  return Array.from(words, (part) => (part.isWordLike ? part.segment : '')).filter(Boolean);
                }
                if (/[\p{Script=Han}]/u.test(text)) {
                  const words = new Intl.Segmenter('zh', { granularity: 'word' }).segment(text);
                  return Array.from(words, (part) => (part.isWordLike ? part.segment : '')).filter(Boolean);
                }
              }
              return text.split(/[\n\r\p{Z}\p{P}]+/u);
            },
          },
        },
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                noResultsText: '未找到相关文档',
                resetButtonTitle: '清除查询条件',
                footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
              },
            },
          },
          'zh-tw': {
            translations: {
              button: { buttonText: '搜尋文件', buttonAriaLabel: '搜尋文件' },
              modal: {
                noResultsText: '找不到相關文件',
                resetButtonTitle: '清除搜尋條件',
                footer: { selectText: '選擇', navigateText: '切換', closeText: '關閉' },
              },
            },
          },
          en: {
            translations: {
              button: { buttonText: 'Search docs', buttonAriaLabel: 'Search docs' },
              modal: {
                noResultsText: 'No results found',
                resetButtonTitle: 'Clear search query',
                footer: { selectText: 'to select', navigateText: 'to navigate', closeText: 'to close' },
              },
            },
          },
          ja: {
            translations: {
              button: { buttonText: 'ドキュメントを検索', buttonAriaLabel: 'ドキュメントを検索' },
              modal: {
                noResultsText: '一致する結果が見つかりません',
                resetButtonTitle: '検索条件をクリア',
                footer: { selectText: '選択', navigateText: '移動', closeText: '閉じる' },
              },
            },
          },
          ko: {
            translations: {
              button: { buttonText: '문서 검색', buttonAriaLabel: '문서 검색' },
              modal: {
                noResultsText: '검색 결과가 없습니다',
                resetButtonTitle: '검색어 지우기',
                footer: { selectText: '선택', navigateText: '이동', closeText: '닫기' },
              },
            },
          },
          de: {
            translations: {
              button: { buttonText: 'Dokumentation durchsuchen', buttonAriaLabel: 'Dokumentation durchsuchen' },
              modal: {
                noResultsText: 'Keine Ergebnisse gefunden',
                resetButtonTitle: 'Suche zurücksetzen',
                footer: { selectText: 'Auswählen', navigateText: 'Navigieren', closeText: 'Schließen' },
              },
            },
          },
        },
      },
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/savulabs/savu' }],
    editLink: {
      pattern: 'https://github.com/savulabs/savu/edit/main/website/docs-site/:path',
      text: '在 GitHub 上编辑此页',
    },
  },

  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'Savu 使用文档',
      description: 'Savu 安装教程、绿联 / 飞牛 / 群晖 / 极空间 NAS WebDAV 与 OneDrive / Dropbox / Google Drive 接入文档',
      themeConfig: {
        outlineTitle: '本页目录',
        docFooter: { prev: '上一篇', next: '下一篇' },
        returnToTopLabel: '回到顶部',
        sidebarMenuLabel: '文档菜单',
        darkModeSwitchLabel: '主题切换',
        nav: [
          { text: '返回官网', link: '/../zh/', target: '_self', noIcon: true },
          { text: '快速开始', link: '/' },
          { text: 'NAS 配置', link: '/nas/', activeMatch: '^/nas/' },
          { text: '网盘配置', link: '/cloud/', activeMatch: '^/cloud/' },
          { text: '采集与复用', link: '/guide/capture', activeMatch: '^/guide/(capture|hover-save|drag-save|batch-capture|media-|screen-|save-html|upload-reuse|remote-drag|records)' },
          { text: '下载扩展', link: '/../zh/#download', target: '_self', noIcon: true },
        ],
        sidebar: docsSidebar('root'),
      },
    },
    'zh-tw': {
      label: '繁體中文',
      lang: 'zh-TW',
      title: 'Savu 使用文件',
      description: 'Savu 安裝教學、綠聯 / 飛牛 / 群暉 / 極空間 NAS WebDAV 與 OneDrive / Dropbox / Google Drive 連線文件',
      themeConfig: {
        outlineTitle: '本頁目錄',
        docFooter: { prev: '上一篇', next: '下一篇' },
        returnToTopLabel: '回到頂部',
        sidebarMenuLabel: '文件選單',
        darkModeSwitchLabel: '主題切換',
        editLink: {
          pattern: 'https://github.com/savulabs/savu/edit/main/website/docs-site/:path',
          text: '在 GitHub 上編輯此頁',
        },
        nav: [
          { text: '返回官網', link: '/../zh-tw/', target: '_self', noIcon: true },
          { text: '快速開始', link: '/zh-tw/' },
          { text: 'NAS 設定', link: '/zh-tw/nas/', activeMatch: '^/zh-tw/nas/' },
          { text: '雲端硬碟', link: '/zh-tw/cloud/', activeMatch: '^/zh-tw/cloud/' },
          { text: '擷取與再利用', link: '/zh-tw/guide/capture', activeMatch: '^/zh-tw/guide/(capture|hover-save|drag-save|batch-capture|media-|screen-|save-html|upload-reuse|remote-drag|records)' },
          { text: '下載擴充功能', link: '/../zh-tw/#download', target: '_self', noIcon: true },
        ],
        sidebar: docsSidebar('zh-tw'),
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      title: 'Savu Docs',
      description: 'Installation, NAS WebDAV setup (UGREEN, fnOS, Synology, ZSpace), and OneDrive / Dropbox / Google Drive OAuth guides',
      themeConfig: {
        editLink: {
          pattern: 'https://github.com/savulabs/savu/edit/main/website/docs-site/:path',
          text: 'Edit this page on GitHub',
        },
        nav: [
          { text: 'Website', link: '/../', target: '_self', noIcon: true },
          { text: 'Quick Start', link: '/en/' },
          { text: 'NAS Setup', link: '/en/nas/', activeMatch: '^/en/nas/' },
          { text: 'Cloud Drives', link: '/en/cloud/', activeMatch: '^/en/cloud/' },
          { text: 'Capture & Reuse', link: '/en/guide/capture', activeMatch: '^/en/guide/(capture|hover-save|drag-save|batch-capture|media-|screen-|save-html|upload-reuse|remote-drag|records)' },
          { text: 'Download', link: '/../#download', target: '_self', noIcon: true },
        ],
        sidebar: docsSidebar('en'),
      },
    },
    ja: {
      label: '日本語',
      lang: 'ja-JP',
      title: 'Savu ドキュメント',
      description: 'Savu のインストール、NAS WebDAV（UGREEN / fnOS / Synology / ZSpace）、OneDrive / Dropbox / Google Drive の設定ガイド',
      themeConfig: {
        outlineTitle: '目次',
        docFooter: { prev: '前のページ', next: '次のページ' },
        returnToTopLabel: 'トップへ戻る',
        sidebarMenuLabel: 'メニュー',
        darkModeSwitchLabel: 'テーマ切替',
        editLink: {
          pattern: 'https://github.com/savulabs/savu/edit/main/website/docs-site/:path',
          text: 'GitHub でこのページを編集',
        },
        nav: [
          { text: '公式サイト', link: '/../ja/', target: '_self', noIcon: true },
          { text: 'クイックスタート', link: '/ja/' },
          { text: 'NAS 設定', link: '/ja/nas/', activeMatch: '^/ja/nas/' },
          { text: 'クラウド連携', link: '/ja/cloud/', activeMatch: '^/ja/cloud/' },
          { text: '保存と再利用', link: '/ja/guide/capture', activeMatch: '^/ja/guide/(capture|hover-save|drag-save|batch-capture|media-|screen-|save-html|upload-reuse|remote-drag|records)' },
          { text: 'ダウンロード', link: '/../ja/#download', target: '_self', noIcon: true },
        ],
        sidebar: docsSidebar('ja'),
      },
    },
    ko: {
      label: '한국어',
      lang: 'ko-KR',
      title: 'Savu 문서',
      description: 'Savu 설치, NAS WebDAV(UGREEN, fnOS, Synology, ZSpace) 및 OneDrive / Dropbox / Google Drive 연동 가이드',
      themeConfig: {
        outlineTitle: '이 페이지 목차',
        docFooter: { prev: '이전 문서', next: '다음 문서' },
        returnToTopLabel: '맨 위로',
        sidebarMenuLabel: '메뉴',
        darkModeSwitchLabel: '테마 전환',
        editLink: {
          pattern: 'https://github.com/savulabs/savu/edit/main/website/docs-site/:path',
          text: 'GitHub에서 이 페이지 편집',
        },
        nav: [
          { text: '공식 웹사이트', link: '/../ko/', target: '_self', noIcon: true },
          { text: '빠른 시작', link: '/ko/' },
          { text: 'NAS 설정', link: '/ko/nas/', activeMatch: '^/ko/nas/' },
          { text: '클라우드 드라이브', link: '/ko/cloud/', activeMatch: '^/ko/cloud/' },
          { text: '수집 및 재사용', link: '/ko/guide/capture', activeMatch: '^/ko/guide/(capture|hover-save|drag-save|batch-capture|media-|screen-|save-html|upload-reuse|remote-drag|records)' },
          { text: '다운로드', link: '/../ko/#download', target: '_self', noIcon: true },
        ],
        sidebar: docsSidebar('ko'),
      },
    },
    de: {
      label: 'Deutsch',
      lang: 'de-DE',
      title: 'Savu Dokumentation',
      description: 'Installation, NAS-WebDAV-Einrichtung (UGREEN, fnOS, Synology, ZSpace) sowie OneDrive-, Dropbox- & Google-Drive-Anleitungen',
      themeConfig: {
        outlineTitle: 'Auf dieser Seite',
        docFooter: { prev: 'Zurück', next: 'Weiter' },
        returnToTopLabel: 'Nach oben',
        sidebarMenuLabel: 'Menü',
        darkModeSwitchLabel: 'Design wechseln',
        editLink: {
          pattern: 'https://github.com/savulabs/savu/edit/main/website/docs-site/:path',
          text: 'Diese Seite auf GitHub bearbeiten',
        },
        nav: [
          { text: 'Webseite', link: '/../de/', target: '_self', noIcon: true },
          { text: 'Schnellstart', link: '/de/' },
          { text: 'NAS-Einrichtung', link: '/de/nas/', activeMatch: '^/de/nas/' },
          { text: 'Cloud-Speicher', link: '/de/cloud/', activeMatch: '^/de/cloud/' },
          { text: 'Erfassen & Reuse', link: '/de/guide/capture', activeMatch: '^/de/guide/(capture|hover-save|drag-save|batch-capture|media-|screen-|save-html|upload-reuse|remote-drag|records)' },
          { text: 'Download', link: '/../de/#download', target: '_self', noIcon: true },
        ],
        sidebar: docsSidebar('de'),
      },
    },
  },
});
