import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, 'dist');
const SITE_ORIGIN = 'https://savu.top';

const HOME_LOCALES = [
  { code: 'en', file: 'en.js', route: '/', outFile: 'index.html', hreflang: 'en', label: 'English', videoLang: 'en', ogImage: '/og-image.png' },
  { code: 'zh-CN', file: 'zh-cn.js', route: '/zh/', outFile: 'zh/index.html', hreflang: 'zh-Hans', label: '简体中文', videoLang: 'zh', ogImage: '/og-image-zh.png' },
  { code: 'zh-TW', file: 'zh-tw.js', route: '/zh-tw/', outFile: 'zh-tw/index.html', hreflang: 'zh-Hant', label: '繁體中文', videoLang: 'zh', ogImage: '/og-image-zh.png' },
  { code: 'ja', file: 'ja.js', route: '/ja/', outFile: 'ja/index.html', hreflang: 'ja', label: '日本語', videoLang: 'en', ogImage: '/og-image.png' },
  { code: 'ko', file: 'ko.js', route: '/ko/', outFile: 'ko/index.html', hreflang: 'ko', label: '한국어', videoLang: 'en', ogImage: '/og-image.png' },
  { code: 'de', file: 'de.js', route: '/de/', outFile: 'de/index.html', hreflang: 'de', label: 'Deutsch', videoLang: 'en', ogImage: '/og-image.png' },
];

const DOC_LOCALES = [
  { prefix: '', hreflang: 'zh-Hans' },
  { prefix: 'zh-tw/', hreflang: 'zh-Hant' },
  { prefix: 'en/', hreflang: 'en' },
  { prefix: 'ja/', hreflang: 'ja' },
  { prefix: 'ko/', hreflang: 'ko' },
  { prefix: 'de/', hreflang: 'de' },
];

function fileHash(absPath) {
  const buf = fs.readFileSync(absPath);
  return crypto.createHash('md5').update(buf).digest('hex').slice(0, 8);
}

function escapeHtmlText(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlAttr(str) {
  return escapeHtmlText(str).replace(/"/g, '&quot;');
}

function loadLocalePack(fileName, code) {
  const src = fs.readFileSync(path.join(__dirname, 'locales', fileName), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(src, sandbox, { filename: fileName });
  const pack = sandbox.window.SAVU_LOCALES?.[code];
  if (!pack) {
    throw new Error(`Locale pack "${code}" not found in locales/${fileName}`);
  }
  return pack;
}

// Tiny inline head script ONLY injected on root `/` so non-English human visitors
// redirect to /zh/, /ja/, /ko/, /de/ BEFORE downloading CSS, posters, or JS (zero wasted requests).
// Crawlers/bots stay on `/` so search engines index the canonical English root cleanly.
const ROOT_REDIRECT_SCRIPT = `<script>(function(){try{if(/bot|crawler|spider|slurp|bingpreview|duckduckbot|baiduspider|yandex|facebookexternalhit|twitterbot/i.test(navigator.userAgent||''))return;var m={'zh-CN':'/zh/','zh-TW':'/zh-tw/',ja:'/ja/',ko:'/ko/',de:'/de/'};var norm=function(r){if(!r)return '';var c=String(r).trim().toLowerCase().replace(/_/g,'-');if(c==='zh'||c==='zh-cn'||c==='zh-hans'||c==='zh-sg')return 'zh-CN';if(c==='zh-tw'||c==='zh-hk'||c==='zh-mo'||c==='zh-hant')return 'zh-TW';if(c==='en'||c.indexOf('en-')===0)return 'en';if(c==='ja'||c.indexOf('ja-')===0)return 'ja';if(c==='ko'||c.indexOf('ko-')===0)return 'ko';if(c==='de'||c.indexOf('de-')===0)return 'de';return '';};var p=new URLSearchParams(location.search).get('lang');var target=norm(p);if(!target){var saved=norm(localStorage.getItem('savu_lang'));if(saved)target=saved;}if(!target){var list=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language]);for(var i=0;i<list.length;i++){var t=norm(list[i]);if(t){target=t;break;}}}if(target&&m[target]){location.replace(m[target]+(location.hash||''));}}catch(e){}})();</script>`;

function prerenderHomePage(templateHtml, locale, hashes) {
  const pack = loadLocalePack(locale.file, locale.code);
  const dict = pack.i18n || {};
  const canonicalUrl = `${SITE_ORIGIN}${locale.route}`;
  const docPrefix = (pack.docPrefix || '/docs/en/').replace(/^\.\//, '/');
  const pageTitle = pack.pageTitle || 'Savu — Save Web Images & Videos Direct to NAS / Cloud';
  const metaDesc = pack.metaDesc || '';
  const ogImageUrl = `${SITE_ORIGIN}${locale.ogImage}`;
  const posterPath =
    locale.videoLang === 'zh'
      ? '/videos/savu-promo-zh-poster.webp'
      : '/videos/savu-promo-en-poster.webp';

  let html = templateHtml;

  // 1. Set <html lang="..." data-static-lang="...">
  html = html.replace(
    /<html lang="[^"]*">/,
    `<html lang="${escapeHtmlAttr(pack.htmlLang || locale.code)}" data-static-lang="${escapeHtmlAttr(locale.code)}">`,
  );

  // 2. Update canonical + inject 7-way hreflang + optional root first-visit redirect
  const hreflangTags = [
    ...HOME_LOCALES.map(
      (l) => `    <link rel="alternate" hreflang="${l.hreflang}" href="${SITE_ORIGIN}${l.route}" />`,
    ),
    `    <link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}/" />`,
  ].join('\n');

  html = html.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${canonicalUrl}" />\n${hreflangTags}`,
  );

  if (locale.code === 'en') {
    html = html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${ROOT_REDIRECT_SCRIPT}`);
  }

  // 3. Localize <title>, meta description, OG & Twitter titles/descriptions/url
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtmlText(pageTitle)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtmlAttr(metaDesc)}" />`,
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*" \/>/,
    `<meta property="og:title" content="${escapeHtmlAttr(pageTitle)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtmlAttr(metaDesc)}" />`,
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*" \/>/,
    `<meta property="og:url" content="${canonicalUrl}" />`,
  );
  html = html.replace(
    /<meta property="og:image" content="[^"]*" \/>/,
    `<meta property="og:image" content="${ogImageUrl}" />`,
  );
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*" \/>/,
    `<meta name="twitter:title" content="${escapeHtmlAttr(pageTitle)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtmlAttr(metaDesc)}" />`,
  );
  html = html.replace(
    /<meta name="twitter:image" content="[^"]*" \/>/,
    `<meta name="twitter:image" content="${ogImageUrl}" />`,
  );

  // 3b. Build localized JSON-LD (WebSite + SoftwareApplication + FAQPage synced 1:1 with visible FAQ)
  const faqItems = Array.isArray(pack.faqItems) ? pack.faqItems : [];
  const jsonLdGraph = [
    {
      '@type': 'WebSite',
      name: 'Savu',
      alternateName: pageTitle,
      url: canonicalUrl,
      inLanguage: pack.htmlLang || locale.code,
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Savu',
      applicationCategory: 'BrowserApplication',
      operatingSystem: 'Chrome, Edge, Chromium',
      softwareVersion: '1.0.1',
      isAccessibleForFree: true,
      license: 'https://github.com/savulabs/savu/blob/main/LICENSE',
      url: canonicalUrl,
      downloadUrl: `${SITE_ORIGIN}/downloads/savu-latest.zip`,
      screenshot: ogImageUrl,
      description: metaDesc,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      sameAs: [
        'https://github.com/savulabs/savu',
        'https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc',
        'https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh',
      ],
    },
    ...(faqItems.length
      ? [
          {
            '@type': 'FAQPage',
            mainEntity: faqItems.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a,
              },
            })),
          },
        ]
      : []),
  ];
  const jsonLdStr = JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph });
  html = html.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${jsonLdStr}</script>`,
  );

  // 3c. Prerender visible FAQ accordion HTML (1:1 identical to FAQPage JSON-LD!)
  if (faqItems.length) {
    const faqHtml = faqItems
      .map(
        (item, idx) =>
          `<details class="faq-item"${idx === 0 ? ' open' : ''}><summary>${escapeHtmlText(item.q)}</summary><p>${escapeHtmlText(item.a)}</p></details>`,
      )
      .join('\n          ');
    html = html.replace(
      '<div class="faq-list" id="faqList"></div>',
      `<div class="faq-list" id="faqList">\n          ${faqHtml}\n        </div>`,
    );
  }

  // 4. Prerender all data-i18n and data-i18n-html elements statically (0 flash!)
  html = html.replace(
    /<([a-z0-9]+)([^>]*?\bdata-i18n="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/gi,
    (full, tag, attrs, key) => {
      if (dict[key] === undefined) return full;
      return `<${tag}${attrs}>${escapeHtmlText(dict[key])}</${tag}>`;
    },
  );
  html = html.replace(
    /<([a-z0-9]+)([^>]*?\bdata-i18n-html="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/gi,
    (full, tag, attrs, key) => {
      if (dict[key] === undefined) return full;
      return `<${tag}${attrs}>${dict[key]}</${tag}>`;
    },
  );

  // 5. Prerender active language label, first hero keyword, and data-doc-path hrefs
  html = html.replace(
    /(<span id="langCurrentLabel">)[^<]*(<\/span>)/,
    `$1${escapeHtmlText(locale.label)}$2`,
  );
  const firstKw = pack.heroKeywords?.[0];
  if (firstKw) {
    html = html.replace(
      /(<span id="heroKeyword"[^>]*>)[^<]*(<\/span>)/,
      `$1${escapeHtmlText(firstKw)}$2`,
    );
  }
  html = html.replace(
    /(<a\b[^>]*?)\bhref="[^"]*"([^>]*?\bdata-doc-path="([^"]*)"[^>]*>)/gi,
    (_full, before, after, docPath) => `${before}href="${docPrefix}${docPath}"${after}`,
  );

  // 6. Set exact locale promo video poster & toggle state (NO src attribute -> 0 MP4 bytes on load!)
  html = html.replace(
    /poster="\.\/videos\/savu-promo-en-poster\.webp"/,
    `poster="${posterPath}"`,
  );
  if (locale.videoLang === 'zh') {
    html = html.replace(
      /<button class="promo-lang-btn" type="button" data-video-lang="zh" role="tab" aria-selected="false">/,
      '<button class="promo-lang-btn active" type="button" data-video-lang="zh" role="tab" aria-selected="true">',
    );
    html = html.replace(
      /<button class="promo-lang-btn active" type="button" data-video-lang="en" role="tab" aria-selected="true">/,
      '<button class="promo-lang-btn" type="button" data-video-lang="en" role="tab" aria-selected="false">',
    );
  }

  // 7. Rewrite relative ./ assets to root-relative / with content hashes for long-term immutable caching
  html = html
    .replace(/href="\.\/styles\.css"/g, `href="/styles.css?v=${hashes.styles}"`)
    .replace(/href="\.\/logo\.svg"/g, 'href="/logo.svg"')
    .replace(/src="\.\/logo\.svg"/g, 'src="/logo.svg"')
    .replace(/href="\.\/icon-128\.png"/g, 'href="/icon-128.png"')
    .replace(/href="\.\/downloads\//g, 'href="/downloads/')
    .replace(/href="\.\/docs\//g, 'href="/docs/')
    .replace(/src="\.\/videos\//g, 'src="/videos/');

  // 8. Replace all 6 blocking locale scripts with ONLY the single active locale bundle + app.js (both defer!)
  html = html.replace(
    /\s*<script src="\.\/locales\/en\.js"><\/script>[\s\S]*?<script src="\.\/app\.js"><\/script>/,
    `\n    <script src="/locales/${locale.file}?v=${hashes.locales[locale.file]}" defer></script>\n    <script src="/app.js?v=${hashes.app}" defer></script>`,
  );

  return html;
}

// 1. Clean dist/
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// 2. Copy static Landing Page assets to dist/
const landingEntries = [
  'styles.css',
  'app.js',
  'logo.svg',
  'icon-128.png',
  'og-image.png',
  'og-image-zh.png',
  'robots.txt',
  '404.html',
  'assets',
  'locales',
  'videos',
  'downloads',
];
for (const entry of landingEntries) {
  const src = path.join(__dirname, entry);
  if (!fs.existsSync(src)) continue;
  fs.cpSync(src, path.join(DIST, entry), { recursive: true });
}

// 3. Prerender all 6 static localized homepages (/, /zh/, /zh-tw/, /ja/, /ko/, /de/)
const hashes = {
  styles: fileHash(path.join(__dirname, 'styles.css')),
  app: fileHash(path.join(__dirname, 'app.js')),
  locales: Object.fromEntries(
    HOME_LOCALES.map((l) => [l.file, fileHash(path.join(__dirname, 'locales', l.file))]),
  ),
};
const templateHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
for (const locale of HOME_LOCALES) {
  const rendered = prerenderHomePage(templateHtml, locale, hashes);
  const outPath = path.join(DIST, locale.outFile);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, rendered, 'utf8');
}
console.log(
  `✓ Prerendered ${HOME_LOCALES.length} localized homepages: ${HOME_LOCALES.map((l) => l.route).join(', ')}`,
);

// 4. Build standalone VitePress docs directly into dist/docs/
console.log('Building VitePress docs into dist/docs/...');
execSync('npx vitepress build docs-site', {
  cwd: __dirname,
  stdio: 'inherit',
});

// 5. Generate unified dist/sitemap.xml covering all 6 Homepage routes + all 6-locale Docs pages
function walkHtmlFiles(dir, baseDir = dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'assets') continue;
      results.push(...walkHtmlFiles(full, baseDir));
    } else if (entry.isFile() && entry.name.endsWith('.html') && entry.name !== '404.html') {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      results.push(rel);
    }
  }
  return results;
}

function htmlRelToRoute(rel) {
  return rel.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
}

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const docsDistDir = path.join(DIST, 'docs');
const docRoutes = walkHtmlFiles(docsDistDir).map(htmlRelToRoute).sort();
const docRouteSet = new Set(docRoutes);
const lastmod = new Date().toISOString().slice(0, 10);

const urlBlocks = [];

// 6 Localized Homepages with 7-way xhtml:link hreflang
const homeAlternates = [
  ...HOME_LOCALES.map(
    (l) => `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${SITE_ORIGIN}${l.route}" />`,
  ),
  `    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}/" />`,
].join('\n');

for (const locale of HOME_LOCALES) {
  urlBlocks.push(`  <url>
    <loc>${SITE_ORIGIN}${locale.route}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
${homeAlternates}
  </url>`);
}

// All localized documentation pages with xhtml:link hreflang alternates
for (const route of docRoutes) {
  let baseSlug = route;
  for (const loc of DOC_LOCALES) {
    if (loc.prefix && route.startsWith(loc.prefix)) {
      baseSlug = route.slice(loc.prefix.length);
      break;
    }
  }

  const locUrl = `${SITE_ORIGIN}/docs/${route}`;
  const isLocaleHome = baseSlug === '';
  const priority = isLocaleHome ? '0.9' : baseSlug.startsWith('nas/') || baseSlug.startsWith('cloud/') ? '0.8' : '0.7';

  const alternates = [];
  for (const loc of DOC_LOCALES) {
    const candidate = `${loc.prefix}${baseSlug}`;
    if (docRouteSet.has(candidate)) {
      alternates.push(
        `    <xhtml:link rel="alternate" hreflang="${loc.hreflang}" href="${escapeXml(`${SITE_ORIGIN}/docs/${candidate}`)}" />`,
      );
    }
  }
  const enCandidate = `en/${baseSlug}`;
  if (docRouteSet.has(enCandidate)) {
    alternates.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${SITE_ORIGIN}/docs/${enCandidate}`)}" />`,
    );
  }

  urlBlocks.push(`  <url>
    <loc>${escapeXml(locUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
${alternates.join('\n')}
  </url>`);
}

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlBlocks.join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemapXml, 'utf8');
console.log(`✓ Generated dist/sitemap.xml (${urlBlocks.length} URLs across 6 homepages + 6-locale docs)`);
console.log('✓ Combined build complete: dist/ (6-Locale Landing Page) + dist/docs/ (VitePress Docs)');
