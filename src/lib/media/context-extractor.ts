import {
  cleanAuthorHint,
  cleanMediaTitleHint,
  extractShortSiteName,
  isGenericMediaFilename,
  isGenericSiteTitle,
} from '../filename';

export interface MediaNamingContext {
  title?: string;
  author?: string;
  site: string;
  /** True when title came only from page-level document.title/og:title instead of element/note context */
  titleIsPageFallback?: boolean;
}

const GENERIC_ALT_RE =
  /^(?:image|img|photo|picture|pic|avatar|logo|icon|banner|cover|poster|thumb(?:nail)?|placeholder|loading|spinner|video|media|file|default|untitled|图片|图像|照片|头像|封面|图标|缩略图|视频|素材|加载中)\s*\d*$/i;

function isMeaningfulAltText(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (trimmed.length < 2) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  if (GENERIC_ALT_RE.test(trimmed)) return false;
  if (isGenericSiteTitle(trimmed)) return false;
  if (isGenericMediaFilename(trimmed)) return false;
  return true;
}

function readFirstText(root: ParentNode | null | undefined, selectors: string[]): string {
  if (!root) return '';
  for (const sel of selectors) {
    try {
      const el = root.querySelector<HTMLElement>(sel);
      const txt = el?.textContent?.replace(/\s+/g, ' ').trim();
      if (txt && txt.length >= 2) return txt;
    } catch {
      // ignore invalid selector
    }
  }
  return '';
}

function readMetaContent(doc: Document, selectors: string[]): string {
  for (const sel of selectors) {
    const val = doc.querySelector<HTMLMetaElement>(sel)?.content?.trim();
    if (val) return val;
  }
  return '';
}

function isElementVisible(el: Element | null): boolean {
  if (!el) return false;
  if (typeof (el as HTMLElement).getBoundingClientRect === 'function') {
    const r = (el as HTMLElement).getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
  }
  return true;
}

function extractXiaohongshuContext(
  doc: Document,
  el?: Element | null,
): { title?: string; author?: string; specific: boolean } {
  // 1. Note detail modal or detail page (#noteContainer / .note-container / .note-detail-mask)
  const closestDetail = el?.closest('#noteContainer, .note-container, .note-detail-mask');
  const activeDetail =
    closestDetail ||
    (el && el.closest('section.note-item, .note-item')
      ? null
      : (() => {
          const modal = doc.querySelector('#noteContainer, .note-container, .note-detail-mask');
          return isElementVisible(modal) ? modal : null;
        })());

  if (activeDetail) {
    const rawTitle =
      readFirstText(activeDetail, [
        '#detail-title',
        '.note-content .title',
        '[class*="detail-title"]',
      ]) ||
      readFirstText(activeDetail, [
        '#detail-desc .note-text',
        '#detail-desc',
        '.note-content .desc',
      ]);
    const rawAuthor = readFirstText(activeDetail, [
      '.author-wrapper .username',
      '.author-container .username',
      '.note-top .username',
      'a.name .username',
      '.author .name',
      '.info .name',
    ]);
    const title = cleanMediaTitleHint(rawTitle, { stripHashtags: false });
    const author = cleanAuthorHint(rawAuthor);
    if (title || author) {
      return { title: title || undefined, author: author || undefined, specific: Boolean(title) };
    }
  }

  // 2. Feed card (hovering a card on explore / search / profile)
  const feedCard = el?.closest('section.note-item, .note-item');
  if (feedCard) {
    const rawTitle = readFirstText(feedCard, ['.footer .title', 'a.title', '.title']);
    const rawAuthor = readFirstText(feedCard, ['.author-wrapper .name', '.author .name', '.name']);
    const title = cleanMediaTitleHint(rawTitle, { stripHashtags: false });
    const author = cleanAuthorHint(rawAuthor);
    if (title || author) {
      return { title: title || undefined, author: author || undefined, specific: Boolean(title) };
    }
  }

  // 3. Direct note URL (/explore/<id> or /discovery/item/<id>) fallback
  const pageTitle = cleanMediaTitleHint(
    readMetaContent(doc, ['meta[property="og:title"]', 'meta[name="og:title"]']) || doc.title,
    { stripHashtags: false },
  );
  const pageAuthor = cleanAuthorHint(
    readFirstText(doc, ['.author-wrapper .username', '.author-container .username']) ||
      readMetaContent(doc, ['meta[name="author"]']),
  );
  return {
    title: pageTitle || undefined,
    author: pageAuthor || undefined,
    specific: false,
  };
}

function extractDouyinContext(
  doc: Document,
  url: URL,
  el?: Element | null,
): { title?: string; author?: string; specific: boolean } {
  const slideRoot =
    el?.closest(
      '[data-e2e="feed-active-video"], .swiper-slide-active, [data-e2e="detail-video-info"], article, [role="article"]',
    ) ||
    doc.querySelector('[data-e2e="feed-active-video"], .swiper-slide-active');

  if (slideRoot) {
    const rawTitle = readFirstText(slideRoot, [
      '[data-e2e="detail-video-info"] h1',
      '[data-e2e="video-desc"]',
      '.video-info-detail .title',
      'h1',
      'h2',
    ]);
    const rawAuthor = readFirstText(slideRoot, [
      '[data-e2e="video-author-name"]',
      '[data-e2e="feed-video-nickname"]',
      '.account-name',
    ]);
    const title = cleanMediaTitleHint(rawTitle, { stripHashtags: false });
    const author = cleanAuthorHint(rawAuthor);
    if (title || author) {
      return { title: title || undefined, author: author || undefined, specific: Boolean(title) };
    }
  }

  if (/^\/video\/\d+/i.test(url.pathname) || /^\/note\/\d+/i.test(url.pathname)) {
    const rawTitle = readFirstText(doc, [
      '[data-e2e="detail-video-info"] h1',
      '[data-e2e="video-desc"]',
      'h1',
    ]);
    const rawAuthor = readFirstText(doc, [
      '[data-e2e="video-author-name"]',
      '[data-e2e="user-info"] .name',
      '.account-name',
    ]);
    const title = cleanMediaTitleHint(rawTitle, { stripHashtags: false });
    const author = cleanAuthorHint(rawAuthor);
    if (title || author) {
      return { title: title || undefined, author: author || undefined, specific: Boolean(title) };
    }
  }

  return {
    title: cleanMediaTitleHint(doc.title, { stripHashtags: false }) || undefined,
    specific: false,
  };
}

function extractBilibiliContext(
  doc: Document,
): { title?: string; author?: string; specific: boolean } {
  const rawTitle =
    readFirstText(doc, ['h1.video-title', '.video-title', '.opus-module-title', 'h1']) ||
    doc.title;
  const rawAuthor =
    readFirstText(doc, [
      '.up-detail-top .up-name',
      '.up-name',
      '.membersinfo-upcard .staff-name',
    ]) || readMetaContent(doc, ['meta[name="author"]']);
  const title = cleanMediaTitleHint(rawTitle, { stripHashtags: false });
  const author = cleanAuthorHint(rawAuthor);
  return {
    title: title || undefined,
    author: author || undefined,
    specific: Boolean(title),
  };
}

function extractXContext(
  doc: Document,
  el?: Element | null,
): { title?: string; author?: string; specific: boolean } {
  const tweet =
    el?.closest('article[data-testid="tweet"], article') ||
    doc.querySelector('article[data-testid="tweet"]');
  if (tweet) {
    const rawText = readFirstText(tweet, ['[data-testid="tweetText"]']);
    const rawUser = readFirstText(tweet, ['[data-testid="User-Name"]']);
    const handleMatch = rawUser.match(/@([a-zA-Z0-9_]{1,24})/);
    const author = cleanAuthorHint(handleMatch?.[1] || rawUser.split('·')[0]);
    const title = cleanMediaTitleHint(rawText, { stripHashtags: false });
    if (title || author) {
      return { title: title || undefined, author: author || undefined, specific: Boolean(title) };
    }
  }
  return {
    title: cleanMediaTitleHint(doc.title, { stripHashtags: false }) || undefined,
    specific: false,
  };
}

function extractWeiboContext(
  doc: Document,
  el?: Element | null,
): { title?: string; author?: string; specific: boolean } {
  const feed = el?.closest('article, [class*="Feed_body"], .wbpro-feed-content');
  if (feed) {
    const rawText = readFirstText(feed, [
      '[class*="detail_wbtext"]',
      '.wbpro-feed-content',
    ]);
    const rawAuthor = readFirstText(feed, [
      '[class*="head_name"]',
      'header a[title]',
    ]);
    const title = cleanMediaTitleHint(rawText, { stripHashtags: false });
    const author = cleanAuthorHint(rawAuthor);
    if (title || author) {
      return { title: title || undefined, author: author || undefined, specific: Boolean(title) };
    }
  }
  return {
    title: cleanMediaTitleHint(doc.title, { stripHashtags: false }) || undefined,
    specific: false,
  };
}

function extractGenericContext(
  doc: Document,
  el?: Element | null,
): { title?: string; author?: string; specific: boolean } {
  const author = cleanAuthorHint(
    readMetaContent(doc, [
      'meta[name="author"]',
      'meta[property="article:author"]',
      'meta[name="twitter:creator"]',
    ]) || readFirstText(doc, ['[rel="author"]']),
  );

  // 1. Closest <figure><figcaption>
  const figcaption = readFirstText(el?.closest('figure'), ['figcaption']);
  if (figcaption) {
    const clean = cleanMediaTitleHint(figcaption, { stripHashtags: false });
    if (clean) return { title: clean, author: author || undefined, specific: true };
  }

  // 2. Meaningful img alt / title
  if (el && el.tagName === 'IMG') {
    const img = el as HTMLImageElement;
    const rawAlt = img.alt || img.title || '';
    if (isMeaningfulAltText(rawAlt)) {
      const clean = cleanMediaTitleHint(rawAlt, { stripHashtags: false });
      if (clean) return { title: clean, author: author || undefined, specific: true };
    }
  }

  // 3. Closest card / article heading
  const container = el?.closest('article, [role="article"], figure, .card');
  if (container) {
    const heading = readFirstText(container, ['h1', 'h2', 'h3']);
    const clean = cleanMediaTitleHint(heading, { stripHashtags: false });
    if (clean) return { title: clean, author: author || undefined, specific: true };
  }

  // 4. Page-level fallback (og:title -> main h1 -> document.title)
  const pageRaw =
    readMetaContent(doc, ['meta[property="og:title"]', 'meta[name="twitter:title"]']) ||
    readFirstText(doc, ['main h1', 'article h1', 'h1']) ||
    doc.title;
  const cleanPage = cleanMediaTitleHint(pageRaw, { stripHashtags: false });
  return {
    title: cleanPage || undefined,
    author: author || undefined,
    specific: false,
  };
}

/**
 * Extract clean semantic naming context (`title`, `author`, `site`) for a media element
 * or the active page, supporting site-specific DOM layouts (Xiaohongshu, Douyin, Bilibili,
 * X/Twitter, Weibo) as well as generic web pages.
 *
 * Note: Raw title retains `#hashtags` so the final `formatMediaFilename` step can honor
 * the user's `stripFilenameHashtags` preference dynamically.
 */
export function extractMediaContext(
  doc: Document,
  pageUrl: string,
  el?: Element | null,
): MediaNamingContext {
  const site = extractShortSiteName(pageUrl);
  let parsed: URL | null = null;
  try {
    parsed = new URL(pageUrl);
  } catch {
    // ignore
  }
  const host = parsed?.hostname.toLowerCase() || '';

  let res: { title?: string; author?: string; specific: boolean };
  if (/(?:^|\.)xiaohongshu\.com$/i.test(host)) {
    res = extractXiaohongshuContext(doc, el);
  } else if (/(?:^|\.)douyin\.com$/i.test(host) && parsed) {
    res = extractDouyinContext(doc, parsed, el);
  } else if (/(?:^|\.)bilibili\.com$/i.test(host)) {
    res = extractBilibiliContext(doc);
  } else if (/(?:^|\.)(?:x\.com|twitter\.com)$/i.test(host)) {
    res = extractXContext(doc, el);
  } else if (/(?:^|\.)weibo\.(?:com|cn)$/i.test(host)) {
    res = extractWeiboContext(doc, el);
  } else {
    res = extractGenericContext(doc, el);
  }

  return {
    title: res.title,
    author: res.author,
    site,
    titleIsPageFallback: !res.specific,
  };
}

export function extractPageContext(doc: Document, pageUrl: string): MediaNamingContext {
  return extractMediaContext(doc, pageUrl, null);
}
