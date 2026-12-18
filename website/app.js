/* Savu Official Website — Multilingual Interactive Controller */

const LOCALE_LABELS = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
  de: 'Deutsch',
};

const SUPPORTED_LANGS = Object.keys(LOCALE_LABELS);
const HERO_PROGRESS_PCTS = [34, 68, 84, 95, 100];

const LOCALE_PATHS = {
  en: '/',
  'zh-CN': '/zh/',
  'zh-TW': '/zh-tw/',
  ja: '/ja/',
  ko: '/ko/',
  de: '/de/',
};

function normalizeSavedLang(raw) {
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

function detectBrowserLang() {
  const candidates = [];
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
    candidates.push(...navigator.languages);
  }
  if (navigator.language) {
    candidates.push(navigator.language);
  }
  for (const raw of candidates) {
    const nav = String(raw || '').trim().toLowerCase().replace(/_/g, '-');
    if (!nav) continue;
    if (/^zh-(tw|hk|mo|hant)\b/.test(nav)) return 'zh-TW';
    if (/^zh\b/.test(nav)) return 'zh-CN';
    if (/^ja\b/.test(nav)) return 'ja';
    if (/^ko\b/.test(nav)) return 'ko';
    if (/^de\b/.test(nav)) return 'de';
    if (/^en\b/.test(nav)) return 'en';
  }
  return 'en';
}

function detectInitialLang() {
  // Static prerendered locale route (/zh/, /zh-tw/, /ja/, /ko/, /de/) always takes precedence
  const staticLang = normalizeSavedLang(document.documentElement.dataset.staticLang);
  if (staticLang && staticLang !== 'en') return staticLang;

  try {
    const urlLang = normalizeSavedLang(new URLSearchParams(window.location.search).get('lang'));
    if (urlLang) return urlLang;
  } catch {
    // ignore URL parsing issues
  }
  if (staticLang) return staticLang;
  try {
    const saved = normalizeSavedLang(localStorage.getItem('savu_lang'));
    if (saved) return saved;
  } catch {
    // ignore storage access errors
  }
  return detectBrowserLang();
}

function normalizeRootHref(href) {
  if (!href) return href;
  if (href.startsWith('./')) return `/${href.slice(2)}`;
  return href;
}

function getLocalePack(code) {
  const packs = window.SAVU_LOCALES || {};
  return packs[code] || packs.en || Object.values(packs)[0];
}

let lang = detectInitialLang();
let currentMode = 0;
let currentSetup = 'nas';
let kwIndex = 0;
let kwTimeout = null;
let heroProgTimeout = null;
let modeAutoTimeout = null;
let modesInView = false;
let modesHovered = false;
let heroProgIdx = 1;

function renderHeroProgress(advance = false) {
  if (advance) heroProgIdx = (heroProgIdx + 1) % HERO_PROGRESS_PCTS.length;
  const idx = heroProgIdx % HERO_PROGRESS_PCTS.length;
  const pct = HERO_PROGRESS_PCTS[idx];
  const pack = getLocalePack(lang);
  const label = pack?.heroProgress?.[idx] || '';
  const pctEl = document.getElementById('heroPct');
  const fillEl = document.getElementById('heroBarFill');
  const stageEl = document.getElementById('heroStageText');
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (fillEl) fillEl.style.width = `${pct}%`;
  if (stageEl) stageEl.textContent = label;
}

function renderKeyword(immediate = false) {
  const el = document.getElementById('heroKeyword');
  if (!el) return;
  const words = getLocalePack(lang)?.heroKeywords || ['Your NAS'];
  if (immediate) {
    el.classList.remove('swapping');
    el.textContent = words[kwIndex % words.length];
    return;
  }
  el.classList.add('swapping');
  window.setTimeout(() => {
    kwIndex = (kwIndex + 1) % words.length;
    el.textContent = words[kwIndex];
    el.classList.remove('swapping');
  }, 260);
}

function scheduleNextKeyword() {
  if (kwTimeout) window.clearTimeout(kwTimeout);
  kwTimeout = window.setTimeout(() => {
    if (!document.hidden && window.scrollY < 750) {
      renderKeyword(false);
    }
    scheduleNextKeyword();
  }, 3200);
}

function scheduleNextHeroProgress() {
  if (heroProgTimeout) window.clearTimeout(heroProgTimeout);
  heroProgTimeout = window.setTimeout(() => {
    if (!document.hidden && window.scrollY < 900) {
      renderHeroProgress(true);
    }
    scheduleNextHeroProgress();
  }, 2600);
}

function scheduleNextMode() {
  if (modeAutoTimeout) window.clearTimeout(modeAutoTimeout);
  modeAutoTimeout = window.setTimeout(() => {
    if (!document.hidden && modesInView && !modesHovered && reelPlaying) {
      renderMode((currentMode + 1) % 4);
    }
    scheduleNextMode();
  }, 8600);
}

function pauseAllTimers() {
  if (kwTimeout) { window.clearTimeout(kwTimeout); kwTimeout = null; }
  if (heroProgTimeout) { window.clearTimeout(heroProgTimeout); heroProgTimeout = null; }
  if (modeAutoTimeout) { window.clearTimeout(modeAutoTimeout); modeAutoTimeout = null; }
  if (reelStepTimer) { window.clearTimeout(reelStepTimer); reelStepTimer = null; }
}

function resumeAllTimers() {
  scheduleNextKeyword();
  scheduleNextHeroProgress();
  scheduleNextMode();
  scheduleNextReelStep();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseAllTimers();
  else resumeAllTimers();
});

const GALLERY_SHOTS = [
  { file: 'capture-batch.webp', portrait: true },
  { file: 'storage-overview.webp', portrait: false },
  { file: 'nas-connection-test.webp', portrait: false },
  { file: 'settings-overview.webp', portrait: false },
];

const TUTORIAL_IMG_SUBDIR = {
  'zh-CN': '',
  'zh-TW': 'zh-tw/',
  en: 'en/',
  ja: 'ja/',
  ko: 'ko/',
  de: 'de/',
};

const NAS_ORDER = ['ugreen', 'synology', 'fnos', 'zspace', 'webdav'];
const CLOUD_ORDER = ['googledrive', 'onedrive', 'dropbox', 'baidu', 'local'];

const SITE_ICONS = {
  bilibili: {
    color: '#fb7299',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4l3 3M17 4l-3 3"/><rect x="3" y="7" width="18" height="13" rx="3.5"/><path d="M8.5 12v2M15.5 12v2"/></svg>',
  },
  tiktok: {
    color: '#25f4ee',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8A4.8 4.8 0 0 1 15 2.5h-3v12.1a2.6 2.6 0 1 1-1.8-2.5V9a5.6 5.6 0 1 0 4.8 5.5V8.4a7.7 7.7 0 0 0 4.5 1.4V6.8a4.7 4.7 0 0 1-2.9-1Z"/></svg>',
  },
  xiaohongshu: {
    color: '#ff2442',
    svg: '<svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="4" width="19" height="16" rx="4.5" fill="currentColor"/><text x="12" y="14.5" text-anchor="middle" fill="#ffffff" font-size="6.4" font-weight="900" font-family="PingFang SC, sans-serif">小红书</text></svg>',
  },
  pinterest: {
    color: '#e60023',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.1-2 .1-2.9l1.3-5.4s-.3-.7-.3-1.7c0-1.6.9-2.8 2.1-2.8 1 0 1.5.7 1.5 1.6 0 1-.6 2.4-1 3.8-.3 1.1.6 2 1.7 2 2 0 3.5-2.1 3.5-5.1 0-2.7-1.9-4.6-4.7-4.6-3.2 0-5.1 2.4-5.1 4.9 0 1 .4 2 .8 2.6.1.1.1.2.1.3l-.3 1.2c-.1.2-.2.3-.4.2-1.5-.7-2.4-2.9-2.4-4.6 0-3.7 2.7-7.1 7.8-7.1 4.1 0 7.3 2.9 7.3 6.8 0 4.1-2.6 7.3-6.1 7.3-1.2 0-2.3-.6-2.7-1.4l-.7 2.8c-.3 1-1 2.3-1.5 3.1A10 10 0 1 0 12 2Z"/></svg>',
  },
  weibo: {
    color: '#f97316',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10.2 19.2c-4.3.4-8-1.5-8.2-4.3-.3-2.8 3-5.5 7.3-5.9 4.3-.4 8 1.5 8.2 4.3.3 2.8-3 5.5-7.3 5.9Zm-.3-8.1c-2.5.2-4.4 1.6-4.3 3.2.2 1.6 2.3 2.6 4.8 2.4 2.5-.2 4.4-1.6 4.3-3.2-.2-1.6-2.3-2.6-4.8-2.4Zm-.7 4.2c-.8.1-1.5-.3-1.5-.9-.1-.6.5-1.1 1.3-1.2.8-.1 1.5.3 1.5.9.1.6-.5 1.1-1.3 1.2Zm6.4-6.9a5.2 5.2 0 0 1 4.1 3.7.7.7 0 0 1-1.4.3 3.8 3.8 0 0 0-3-2.6.7.7 0 0 1 .3-1.4Zm.7-2.8a8.2 8.2 0 0 1 6.3 5.8.7.7 0 1 1-1.4.3 6.8 6.8 0 0 0-5.2-4.7.7.7 0 0 1 .3-1.4Z"/></svg>',
  },
  x: {
    color: '#f1f5f9',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.2 3h3.2l-7 8 8.2 10h-6.4l-5-6.6L5.5 21H2.3l7.5-8.6L2 3h6.6l4.5 6L18.2 3Zm-1.1 16.2h1.8L7.5 4.7H5.6l11.5 14.5Z"/></svg>',
  },
  instagram: {
    color: '#f472b6',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>',
  },
  dribbble: {
    color: '#ec4899',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M8.6 3.2c3.2 4.3 5.5 9.1 6.7 17.4M2.7 10.6c5.8.1 11.4-.9 15.8-4.5M21.3 13.4c-5.2-1.2-10.7.1-14.6 5.2"/></svg>',
  },
  unsplash: {
    color: '#34d399',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.6" fill="currentColor" stroke="none"/><path d="M21 15.5l-4.8-4.6a1.4 1.4 0 0 0-2 0L6 19"/></svg>',
  },
  pixiv: {
    color: '#38bdf8',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 20V5.5h5.2a4.8 4.8 0 0 1 0 9.6H7.5"/><path d="M5 6.8C6.6 5.4 8.7 4.8 11 4.8"/></svg>',
  },
  reddit: {
    color: '#fb923c',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.5" r="6.5"/><circle cx="9.6" cy="12.6" r="1" fill="currentColor" stroke="none"/><circle cx="14.4" cy="12.6" r="1" fill="currentColor" stroke="none"/><path d="M9.5 16c.8.7 1.6 1 2.5 1s1.7-.3 2.5-1"/><path d="M12 7l1.5-3.5L17 4.2"/><circle cx="18.2" cy="4.5" r="1.3"/></svg>',
  },
  vimeo: {
    color: '#38bdf8',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="3.5"/><polygon points="10 9 16 12 10 15 10 9" fill="currentColor" stroke="none"/></svg>',
  },
};

function getTutorialImgUrl(file) {
  const subdir = TUTORIAL_IMG_SUBDIR[lang] ?? 'en/';
  return `/docs/images/tutorial/${subdir}${file}`;
}

function reorderBrandWalls() {
  const isCN = lang === 'zh-CN';
  const nasWall = document.getElementById('nasBrandWall');
  if (nasWall) {
    for (const key of NAS_ORDER) {
      const card = nasWall.querySelector(`[data-nas-brand="${key}"]`);
      if (card) nasWall.appendChild(card);
    }
  }
  const cloudWall = document.getElementById('cloudBrandWall');
  if (cloudWall) {
    for (const key of CLOUD_ORDER) {
      const card = cloudWall.querySelector(`[data-cloud-brand="${key}"]`);
      if (card) cloudWall.appendChild(card);
    }
  }
  const roadmapLeft = document.getElementById('roadmapLeft');
  if (roadmapLeft) {
    roadmapLeft.style.display = isCN ? '' : 'none';
  }
}

function renderSites() {
  const grid = document.getElementById('sitesGrid');
  if (!grid) return;
  const pack = getLocalePack(lang);
  const list = pack?.sitesList || [];
  grid.innerHTML = list
    .map((site) => {
      const meta = SITE_ICONS[site.icon] || SITE_ICONS.unsplash;
      return `
        <div class="site-cell">
          <span class="site-logo" style="color: ${meta.color};" aria-hidden="true">${meta.svg}</span>
          <h4>${site.title}</h4>
          <p>${site.desc}</p>
        </div>
      `;
    })
    .join('');
}

function buildGalleryShotHtml(idx, item, isLightbox) {
  const shot = GALLERY_SHOTS[idx] || GALLERY_SHOTS[0];
  const src = getTutorialImgUrl(shot.file);
  const alt = (item?.title || 'Savu interface').replace(/"/g, '&quot;');
  if (isLightbox) {
    return `<img class="shot-lb-img" src="${src}" alt="${alt}" />`;
  }
  return `
    <div class="shot-img-wrap${shot.portrait ? ' is-portrait' : ''}">
      <img class="shot-img" src="${src}" alt="${alt}" loading="lazy" />
    </div>
  `;
}

function renderFaq() {
  const listEl = document.getElementById('faqList');
  if (!listEl) return;
  const items = getLocalePack(lang)?.faqItems || [];
  if (!items.length) return;
  const esc = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  listEl.innerHTML = items
    .map(
      (item, idx) =>
        `<details class="faq-item"${idx === 0 ? ' open' : ''}><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`,
    )
    .join('');
}

function applyI18n() {
  const pack = getLocalePack(lang);
  if (!pack) return;
  const dict = pack.i18n || {};

  document.documentElement.lang = pack.htmlLang || lang;
  if (pack.pageTitle) document.title = pack.pageTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && pack.metaDesc) metaDesc.setAttribute('content', pack.metaDesc);

  const labelEl = document.getElementById('langCurrentLabel');
  if (labelEl) labelEl.textContent = LOCALE_LABELS[lang] || 'English';
  document.querySelectorAll('.lang-option').forEach((btn) => {
    const active = btn.dataset.lang === lang;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (dict[key]) el.innerHTML = dict[key];
  });
  document.querySelectorAll('[data-doc-path]').forEach((el) => {
    const p = el.getAttribute('data-doc-path') || '';
    const prefix = normalizeRootHref(pack.docPrefix || '/docs/en/');
    el.setAttribute('href', `${prefix}${p}`);
  });

  reorderBrandWalls();
  renderSites();
  renderKeyword(true);
  renderHeroProgress(false);
  renderMode(currentMode);
  renderSetup(currentSetup);
  renderGallery();
  renderFaq();
  syncPromoVideoForLang();
}

function renderGallery() {
  const grid = document.getElementById('shotGrid');
  if (!grid) return;
  const pack = getLocalePack(lang);
  const cards = pack?.gallery?.cards || [];
  const zoomText = pack?.i18n?.['gal.zoom'] || 'Zoom';
  grid.innerHTML = cards
    .map(
      (item, idx) => `
      <article class="shot-card" data-shot-idx="${idx}" tabindex="0" role="button">
        <div class="shot-frame">
          ${buildGalleryShotHtml(idx, item, false)}
        </div>
        <div class="shot-caption">
          <div class="shot-caption-head">
            <h3>${item.title}</h3>
            <span class="shot-zoom-badge">🔍 ${zoomText}</span>
          </div>
          <p>${item.desc}</p>
        </div>
      </article>
    `,
    )
    .join('');

  grid.querySelectorAll('.shot-card').forEach((card) => {
    const open = () => openShotLightbox(Number(card.dataset.shotIdx));
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}

function openShotLightbox(idx) {
  const pack = getLocalePack(lang);
  const item = pack?.gallery?.cards?.[idx];
  const lb = document.getElementById('shotLightbox');
  if (!item || !lb) return;
  document.getElementById('shotLbTitle').textContent = item.title;
  document.getElementById('shotLbStage').innerHTML = buildGalleryShotHtml(idx, item, true);
  document.getElementById('shotLbFoot').textContent = item.desc;
  lb.classList.add('open');
  lb.setAttribute('aria-hidden', 'false');
}

function closeShotLightbox() {
  const lb = document.getElementById('shotLightbox');
  if (!lb) return;
  lb.classList.remove('open');
  lb.setAttribute('aria-hidden', 'true');
}

function renderSetup(key) {
  currentSetup = key;
  const pack = getLocalePack(lang);
  const setupMap = pack?.setup || {};
  const info = setupMap[key] || setupMap.nas;
  const titleEl = document.getElementById('setupTitle');
  const descEl = document.getElementById('setupDesc');
  const mainDocEl = document.getElementById('setupMainDocLink');
  const stepsEl = document.getElementById('setupSteps');
  const linksEl = document.getElementById('setupLinks');
  if (!titleEl || !stepsEl || !info) return;

  titleEl.textContent = info.title;
  descEl.textContent = info.desc;
  mainDocEl.textContent = info.mainDoc.label;
  mainDocEl.setAttribute('href', normalizeRootHref(info.mainDoc.href));

  stepsEl.innerHTML = info.steps
    .map(
      (s, i) => `
        <div class="setup-step">
          <span class="setup-num">${i + 1}</span>
          <h4>${s.title}</h4>
          <p>${s.body}</p>
        </div>
      `,
    )
    .join('');

  linksEl.innerHTML = info.links
    .map(
      (l) =>
        `<a class="setup-doc-pill ${l.secondary ? 'secondary' : ''}" href="${normalizeRootHref(l.href)}">${l.label}</a>`,
    )
    .join('');

  document.querySelectorAll('.setup-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.setup === key);
  });
}

const REEL_URLS_CN = [
  '🔒 bilibili.com/video/BV1aurora1080p',
  '🔒 huaban.com/boards/editorial-2026',
  '🔒 unsplash.com/collections/architecture',
  '🔒 chatgpt.com/c/banner-design-review',
];
const REEL_URLS_GLOBAL = [
  '🔒 vimeo.com/showcase/aurora1080p',
  '🔒 dribbble.com/shots/editorial-2026',
  '🔒 unsplash.com/collections/architecture',
  '🔒 chatgpt.com/c/banner-design-review',
];

let reelPlaying = true;
let reelStep = 0;
let reelStepTimer = null;

function triggerReelClick(xPct, yPct) {
  const ring = document.getElementById('reelClickRing');
  if (!ring) return;
  ring.style.left = `${xPct}%`;
  ring.style.top = `${yPct}%`;
  ring.classList.remove('pop');
  void ring.offsetWidth;
  ring.classList.add('pop');
}

function setReelCursor(xPct, yPct) {
  const cur = document.getElementById('reelCursor');
  if (!cur) return;
  cur.style.left = `${xPct}%`;
  cur.style.top = `${yPct}%`;
}

function showReelToast(text) {
  const toast = document.getElementById('reelToast');
  if (!toast) return;
  if (!text) {
    toast.classList.remove('show');
    return;
  }
  toast.textContent = text;
  toast.classList.add('show');
}

function resetReelSceneElements() {
  showReelToast('');
  document.getElementById('rs0Pill')?.classList.remove('show', 'clicked');
  document.getElementById('rs0Menu')?.classList.remove('show');
  document.getElementById('rs0Transfer')?.classList.remove('show');
  const rs0Fill = document.getElementById('rs0Fill');
  if (rs0Fill) rs0Fill.style.width = '0%';

  const ghost = document.getElementById('rs1Ghost');
  if (ghost) {
    ghost.classList.remove('dragging');
    ghost.style.left = '14%';
    ghost.style.top = '18%';
  }
  document.getElementById('rs1Dock')?.classList.remove('show');
  document.getElementById('rs1Drop')?.classList.remove('over');

  for (let i = 0; i < 4; i++) {
    document.getElementById(`rs2Item${i}`)?.classList.remove('sel');
  }

  document.getElementById('rs3Chip')?.classList.remove('show');
  document.getElementById('rs3Modal')?.classList.remove('show');
}

function applyReelFrame(modeIdx, stepIdx) {
  const capEl = document.getElementById('reelStepCaption');
  const fillEl = document.getElementById('reelTimelineFill');
  if (fillEl) fillEl.style.width = `${((stepIdx + 1) / 4) * 100}%`;

  const reel = getLocalePack(lang)?.reel;
  if (!reel) return;
  const setCap = (text) => {
    if (capEl) capEl.textContent = text;
  };

  if (modeIdx === 0) {
    const r = reel.m0;
    const pill = document.getElementById('rs0Pill');
    const menu = document.getElementById('rs0Menu');
    const tr = document.getElementById('rs0Transfer');
    const stage = document.getElementById('rs0Stage');
    const pct = document.getElementById('rs0Pct');
    const fill = document.getElementById('rs0Fill');
    if (stepIdx === 0) {
      resetReelSceneElements();
      setReelCursor(36, 44);
      pill?.classList.add('show');
      setCap(r.c0);
    } else if (stepIdx === 1) {
      setReelCursor(22, 14);
      pill?.classList.add('show', 'clicked');
      menu?.classList.add('show');
      triggerReelClick(22, 14);
      setCap(r.c1);
    } else if (stepIdx === 2) {
      menu?.classList.remove('show');
      setReelCursor(22, 24);
      triggerReelClick(22, 24);
      tr?.classList.add('show');
      if (stage) stage.textContent = r.stage;
      if (pct) pct.textContent = '82%';
      if (fill) fill.style.width = '82%';
      setCap(r.c2);
    } else {
      if (pct) pct.textContent = '100%';
      if (fill) fill.style.width = '100%';
      showReelToast(r.toast);
      setCap(r.c3);
    }
    return;
  }

  if (modeIdx === 1) {
    const r = reel.m1;
    const ghost = document.getElementById('rs1Ghost');
    const dock = document.getElementById('rs1Dock');
    const drop = document.getElementById('rs1Drop');
    if (stepIdx === 0) {
      resetReelSceneElements();
      setReelCursor(20, 28);
      setCap(r.c0);
    } else if (stepIdx === 1) {
      setReelCursor(32, 36);
      if (ghost) {
        ghost.classList.add('dragging');
        ghost.style.left = '24%';
        ghost.style.top = '26%';
      }
      dock?.classList.add('show');
      setCap(r.c1);
    } else if (stepIdx === 2) {
      setReelCursor(48, 44);
      if (ghost) {
        ghost.style.left = '38%';
        ghost.style.top = '34%';
      }
      drop?.classList.add('over');
      setCap(r.c2);
    } else {
      ghost?.classList.remove('dragging');
      drop?.classList.remove('over');
      triggerReelClick(48, 44);
      showReelToast(r.toast);
      setCap(r.c3);
    }
    return;
  }

  if (modeIdx === 2) {
    const r = reel.m2;
    if (stepIdx === 0) {
      resetReelSceneElements();
      setReelCursor(18, 42);
      document.getElementById('rs2Item0')?.classList.add('sel');
      triggerReelClick(18, 42);
      setCap(r.c0);
    } else if (stepIdx === 1) {
      setReelCursor(62, 42);
      document.getElementById('rs2Item1')?.classList.add('sel');
      document.getElementById('rs2Item2')?.classList.add('sel');
      document.getElementById('rs2Item3')?.classList.add('sel');
      triggerReelClick(62, 42);
      setCap(r.c1);
    } else if (stepIdx === 2) {
      setReelCursor(86, 88);
      triggerReelClick(86, 88);
      setCap(r.c2);
    } else {
      showReelToast(r.toast);
      setCap(r.c3);
    }
    return;
  }

  // Scene 3: Upload reuse & opt-in upload interception
  const r = reel.m3;
  const modal = document.getElementById('rs3Modal');
  const chip = document.getElementById('rs3Chip');
  if (stepIdx === 0) {
    resetReelSceneElements();
    setReelCursor(84, 24);
    setCap(r.c0);
  } else if (stepIdx === 1) {
    triggerReelClick(84, 24);
    modal?.classList.add('show');
    setReelCursor(52, 58);
    setCap(r.c1);
  } else if (stepIdx === 2) {
    setReelCursor(82, 72);
    triggerReelClick(82, 72);
    setCap(r.c2);
  } else {
    modal?.classList.remove('show');
    chip?.classList.add('show');
    showReelToast(r.toast);
    setCap(r.c3);
  }
}

function scheduleNextReelStep() {
  if (reelStepTimer) window.clearTimeout(reelStepTimer);
  reelStepTimer = window.setTimeout(() => {
    if (!document.hidden && reelPlaying && modesInView) {
      reelStep = (reelStep + 1) % 4;
      applyReelFrame(currentMode, reelStep);
    }
    scheduleNextReelStep();
  }, 1900);
}

function renderMode(idx) {
  currentMode = idx;
  reelStep = 0;
  const info = getLocalePack(lang)?.modes?.[idx];
  if (!info) return;
  document.getElementById('modeTitle').textContent = info.title;
  document.getElementById('modeDesc').textContent = info.desc;
  const ul = document.getElementById('modeBullets');
  ul.innerHTML = info.bullets.map((b) => `<li>${b}</li>`).join('');

  const urlEl = document.getElementById('reelUrl');
  const reelUrls = lang === 'zh-CN' ? REEL_URLS_CN : REEL_URLS_GLOBAL;
  if (urlEl) urlEl.textContent = reelUrls[idx] || reelUrls[0];

  document.querySelectorAll('.mode-tab').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.mode) === idx);
  });
  document.querySelectorAll('.rs-scene').forEach((sc) => {
    sc.classList.toggle('active', Number(sc.dataset.scene) === idx);
  });

  applyReelFrame(idx, 0);
  scheduleNextReelStep();
}

// Mouse spotlight on Save & Bento cards
document.querySelectorAll('.bento-card, .save-card').forEach((card) => {
  card.addEventListener('mousemove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

// One-shot scroll reveal
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 },
);
document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// Language dropdown menu
const langMenu = document.getElementById('langMenu');
const langToggle = document.getElementById('langToggle');
function setLangMenuOpen(open) {
  if (!langMenu || !langToggle) return;
  langMenu.classList.toggle('open', open);
  langToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
}

langToggle?.addEventListener('click', (e) => {
  e.stopPropagation();
  setLangMenuOpen(!langMenu?.classList.contains('open'));
});

document.querySelectorAll('.lang-option').forEach((btn) => {
  btn.addEventListener('click', () => {
    const next = normalizeSavedLang(btn.dataset.lang);
    if (!next) return;
    try {
      localStorage.setItem('savu_lang', next);
    } catch {
      // ignore
    }
    setLangMenuOpen(false);
    // On built static multi-path site, navigate directly to the localized route for instant 0-flash paint
    if (document.documentElement.dataset.staticLang) {
      const targetPath = LOCALE_PATHS[next] || '/';
      if (window.location.pathname !== targetPath) {
        window.location.assign(`${targetPath}${window.location.hash || ''}`);
        return;
      }
    }
    lang = next;
    applyI18n();
  });
});

document.addEventListener('click', (e) => {
  if (langMenu && !langMenu.contains(e.target)) {
    setLangMenuOpen(false);
  }
});

document.querySelectorAll('.setup-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    renderSetup(btn.dataset.setup);
  });
});

const modesSection = document.getElementById('modes');
if (modesSection) {
  const modeVisObserver = new IntersectionObserver(
    (entries) => {
      modesInView = Boolean(entries[0]?.isIntersecting);
    },
    { threshold: 0.35 },
  );
  modeVisObserver.observe(modesSection);
  const stage = modesSection.querySelector('.showcase-stage');
  if (stage) {
    stage.addEventListener('mouseenter', () => {
      modesHovered = true;
    });
    stage.addEventListener('mouseleave', () => {
      modesHovered = false;
    });
  }
}

document.querySelectorAll('.mode-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    renderMode(Number(btn.dataset.mode));
    scheduleNextMode();
  });
});

document.getElementById('reelPlayBtn')?.addEventListener('click', () => {
  reelPlaying = !reelPlaying;
  const btn = document.getElementById('reelPlayBtn');
  if (btn) btn.textContent = reelPlaying ? '⏸' : '▶';
  if (reelPlaying) scheduleNextReelStep();
});

document.getElementById('reelTimeline')?.addEventListener('click', (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width));
  reelStep = Math.floor(ratio * 4);
  applyReelFrame(currentMode, reelStep);
  scheduleNextReelStep();
});

document.getElementById('shotLbClose')?.addEventListener('click', closeShotLightbox);
document.getElementById('shotLightbox')?.addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeShotLightbox();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeShotLightbox();
    setLangMenuOpen(false);
  }
});

// Bilingual promo video controller (zero MP4 bytes loaded until user clicks play)
const PROMO_VIDEOS = {
  zh: {
    src: '/videos/savu-promo-zh.mp4',
    poster: '/videos/savu-promo-zh-poster.webp',
  },
  en: {
    src: '/videos/savu-promo-en.mp4',
    poster: '/videos/savu-promo-en-poster.webp',
  },
};
let activePromoLang = null;

function setPromoVideoLang(code, autoplay = false) {
  const key = code === 'zh' ? 'zh' : 'en';
  const video = document.getElementById('promoVideo');
  const overlay = document.getElementById('promoPlayBtn');
  if (!video) return;

  const asset = PROMO_VIDEOS[key];
  const langChanged = activePromoLang !== key;
  activePromoLang = key;

  document.querySelectorAll('.promo-lang-btn').forEach((btn) => {
    const active = btn.dataset.videoLang === key;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  if (video.getAttribute('poster') !== asset.poster) {
    video.setAttribute('poster', asset.poster);
  }

  if (autoplay) {
    if (video.getAttribute('src') !== asset.src) {
      video.setAttribute('src', asset.src);
      video.load();
    }
    overlay?.classList.add('hidden');
    video.play().catch(() => {
      overlay?.classList.remove('hidden');
    });
  } else if (langChanged && video.hasAttribute('src')) {
    // Only reset already-loaded video without eagerly fetching the new MP4 until play
    video.pause();
    video.removeAttribute('src');
    video.load();
    overlay?.classList.remove('hidden');
  }
}

function syncPromoVideoForLang() {
  const preferred = lang === 'zh-CN' || lang === 'zh-TW' ? 'zh' : 'en';
  setPromoVideoLang(preferred, false);
}

const promoVideoEl = document.getElementById('promoVideo');
const promoPlayBtn = document.getElementById('promoPlayBtn');
promoPlayBtn?.addEventListener('click', () => {
  setPromoVideoLang(activePromoLang || (lang === 'zh-CN' || lang === 'zh-TW' ? 'zh' : 'en'), true);
});
promoVideoEl?.addEventListener('play', () => {
  promoPlayBtn?.classList.add('hidden');
});
promoVideoEl?.addEventListener('ended', () => {
  promoPlayBtn?.classList.remove('hidden');
});
document.querySelectorAll('.promo-lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const wasPlaying = Boolean(promoVideoEl && !promoVideoEl.paused && !promoVideoEl.ended);
    setPromoVideoLang(btn.dataset.videoLang, wasPlaying);
  });
});

// Sync language seamlessly if changed in VitePress Docs (another tab or before Browser Back)
function syncFromSharedLangStorage() {
  try {
    const saved = normalizeSavedLang(localStorage.getItem('savu_lang'));
    if (!saved || saved === lang) return;
    if (document.documentElement.dataset.staticLang) {
      const targetPath = LOCALE_PATHS[saved] || '/';
      if (window.location.pathname !== targetPath) {
        window.location.replace(`${targetPath}${window.location.hash || ''}`);
        return;
      }
    }
    lang = saved;
    applyI18n();
  } catch {
    // ignore storage access errors
  }
}

window.addEventListener('storage', (e) => {
  if (e.key === 'savu_lang') syncFromSharedLangStorage();
});

window.addEventListener('pageshow', (e) => {
  if (e.persisted) syncFromSharedLangStorage();
});

// Boot
try {
  if (lang) localStorage.setItem('savu_lang', lang);
} catch {
  // ignore storage access errors
}
applyI18n();
resumeAllTimers();
