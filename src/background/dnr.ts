import { getAllCloudExcludedDomains } from '../lib/cloud/registry';

let nextTempRuleId = 9500;

export const HOTLINK_STRICT_CDN_RE =
  /(?:^|\.)(?:weibocdn\.com|sinaimg\.cn|bilivideo\.com|bilivideo\.cn|hdslb\.com|xhscdn\.com|douyinvod\.com|pximg\.net|qpic\.cn)$/i;

export function inferFallbackRefererForUrl(
  rawUrl: string | undefined,
): { referer: string; origin: string } | null {
  if (!rawUrl) return null;
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (/(?:^|\.)(?:weibocdn\.com|sinaimg\.cn)$/.test(host)) {
      return { referer: 'https://weibo.com/', origin: 'https://weibo.com' };
    }
    if (/(?:^|\.)(?:bilivideo\.com|bilivideo\.cn|hdslb\.com)$/.test(host)) {
      return { referer: 'https://www.bilibili.com/', origin: 'https://www.bilibili.com' };
    }
    if (/(?:^|\.)xhscdn\.com$/.test(host)) {
      return { referer: 'https://www.xiaohongshu.com/', origin: 'https://www.xiaohongshu.com' };
    }
    if (/(?:^|\.)douyinvod\.com$/.test(host)) {
      return { referer: 'https://www.douyin.com/', origin: 'https://www.douyin.com' };
    }
    if (/(?:^|\.)pximg\.net$/.test(host)) {
      return { referer: 'https://www.pixiv.net/', origin: 'https://www.pixiv.net' };
    }
  } catch {
    // ignore
  }
  return null;
}

export function requiresRefererFetchProxy(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    return HOTLINK_STRICT_CDN_RE.test(new URL(rawUrl).hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Dynamically injects short-lived DNR session rules with tabIds: [-1] (Service Worker + Offscreen Document)
 * for the exact CDN hostnames being fetched, guaranteeing Referer/Origin match even on rotating PCDN/MCDN nodes.
 */
export async function withTempRefererRules<T>(
  urls: Array<string | undefined>,
  pageUrl: string,
  fn: () => Promise<T>,
): Promise<T> {
  if (!chrome.declarativeNetRequest?.updateSessionRules) {
    return fn();
  }
  let referer = '';
  let origin = '';
  try {
    const parsedPage = new URL(pageUrl);
    if (parsedPage.protocol === 'http:' || parsedPage.protocol === 'https:') {
      referer = parsedPage.href;
      origin = parsedPage.origin;
    }
  } catch {
    // ignore invalid pageUrl
  }
  if (!referer) {
    for (const raw of urls) {
      const inferred = inferFallbackRefererForUrl(raw);
      if (inferred) {
        referer = inferred.referer;
        origin = inferred.origin;
        break;
      }
    }
  }
  if (!referer) return fn();

  const hostnames = new Set<string>();
  for (const raw of urls) {
    if (!raw) continue;
    try {
      const u = new URL(raw);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        hostnames.add(u.hostname);
      }
    } catch {
      // ignore
    }
  }
  if (hostnames.size === 0) return fn();

  const addedIds: number[] = [];
  const addRules: chrome.declarativeNetRequest.Rule[] = [];
  for (const hostname of hostnames) {
    const id = nextTempRuleId++;
    if (nextTempRuleId > 9980) nextTempRuleId = 9500;
    addedIds.push(id);
    addRules.push({
      id,
      priority: 10,
      action: {
        type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
        requestHeaders: [
          {
            header: 'Referer',
            operation: chrome.declarativeNetRequest.HeaderOperation.SET,
            value: referer,
          },
          {
            header: 'Origin',
            operation: chrome.declarativeNetRequest.HeaderOperation.SET,
            value: origin,
          },
        ],
      },
      condition: {
        tabIds: [-1],
        urlFilter: `||${hostname}`,
        resourceTypes: [
          chrome.declarativeNetRequest.ResourceType.MAIN_FRAME,
          chrome.declarativeNetRequest.ResourceType.XMLHTTPREQUEST,
          chrome.declarativeNetRequest.ResourceType.MEDIA,
          chrome.declarativeNetRequest.ResourceType.IMAGE,
          chrome.declarativeNetRequest.ResourceType.OTHER,
        ],
      },
    });
  }

  try {
    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: addedIds,
      addRules,
    });
  } catch {
    // Proceed even if rule update fails
  }

  try {
    return await fn();
  } finally {
    chrome.declarativeNetRequest
      .updateSessionRules({ removeRuleIds: addedIds })
      .catch(() => {});
  }
}

/**
 * Broad short-lived Referer rule for HLS playlists whose segments/keys may live on
 * different CDN hosts than the root .m3u8 URL. Excludes storage upload domains.
 */
export async function withHlsRefererRule<T>(
  pageUrl: string,
  excludedHosts: string[],
  fn: () => Promise<T>,
): Promise<T> {
  if (!chrome.declarativeNetRequest?.updateSessionRules) {
    return fn();
  }
  let referer = '';
  let origin = '';
  try {
    const parsedPage = new URL(pageUrl);
    if (parsedPage.protocol === 'http:' || parsedPage.protocol === 'https:') {
      referer = parsedPage.href;
      origin = parsedPage.origin;
    }
  } catch {
    // ignore
  }
  if (!referer) return fn();

  const id = nextTempRuleId++;
  if (nextTempRuleId > 9980) nextTempRuleId = 9500;

  const excludedRequestDomains = Array.from(
    new Set([...getAllCloudExcludedDomains(), ...excludedHosts].filter(Boolean)),
  );

  try {
    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [id],
      addRules: [
        {
          id,
          priority: 8,
          action: {
            type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
            requestHeaders: [
              {
                header: 'Referer',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: referer,
              },
              {
                header: 'Origin',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: origin,
              },
            ],
          },
          condition: {
            tabIds: [-1],
            excludedRequestDomains,
            resourceTypes: [
              chrome.declarativeNetRequest.ResourceType.XMLHTTPREQUEST,
              chrome.declarativeNetRequest.ResourceType.MEDIA,
              chrome.declarativeNetRequest.ResourceType.OTHER,
            ],
          },
        },
      ],
    });
  } catch {
    // proceed even if rule registration fails
  }

  try {
    return await fn();
  } finally {
    chrome.declarativeNetRequest
      .updateSessionRules({ removeRuleIds: [id] })
      .catch(() => {});
  }
}

/**
 * Installs baseline DNR session rules so background/offscreen fetches to hotlink-protected
 * Chinese/global media CDNs include valid Referer/Origin headers.
 */
export function setupMediaRefererRules(): void {
  if (!chrome.declarativeNetRequest?.updateSessionRules) return;
  const allMediaTypes = [
    chrome.declarativeNetRequest.ResourceType.XMLHTTPREQUEST,
    chrome.declarativeNetRequest.ResourceType.MEDIA,
    chrome.declarativeNetRequest.ResourceType.IMAGE,
    chrome.declarativeNetRequest.ResourceType.OTHER,
  ];
  chrome.declarativeNetRequest
    .updateSessionRules({
      removeRuleIds: [9101, 9102, 9103, 9104, 9105],
      addRules: [
        {
          id: 9101,
          priority: 1,
          action: {
            type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
            requestHeaders: [
              {
                header: 'Referer',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: 'https://www.bilibili.com/',
              },
              {
                header: 'Origin',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: 'https://www.bilibili.com',
              },
            ],
          },
          condition: {
            tabIds: [-1],
            requestDomains: [
              'bilivideo.com',
              'bilivideo.cn',
              'bilivideo.net',
              'hdslb.com',
              'biliapi.net',
              'biliapi.com',
              'acgvideo.com',
              'szbdyd.com',
              'akamaized.net',
            ],
            resourceTypes: allMediaTypes,
          },
        },
        {
          id: 9102,
          priority: 1,
          action: {
            type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
            requestHeaders: [
              {
                header: 'Referer',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: 'https://www.douyin.com/',
              },
              {
                header: 'Origin',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: 'https://www.douyin.com',
              },
            ],
          },
          condition: {
            tabIds: [-1],
            requestDomains: [
              'douyinvod.com',
              'douyinpic.com',
              'byteimg.com',
              'bytedance.com',
              'ibytedtos.com',
              'snssdk.com',
              'zjcdn.com',
              'toutiaovod.com',
              'ixigua.com',
            ],
            resourceTypes: allMediaTypes,
          },
        },
        {
          id: 9103,
          priority: 1,
          action: {
            type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
            requestHeaders: [
              {
                header: 'Referer',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: 'https://www.xiaohongshu.com/',
              },
            ],
          },
          condition: {
            tabIds: [-1],
            requestDomains: ['xhscdn.com', 'xiaohongshu.com'],
            resourceTypes: allMediaTypes,
          },
        },
        {
          id: 9104,
          priority: 1,
          action: {
            type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
            requestHeaders: [
              {
                header: 'Referer',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: 'https://www.pixiv.net/',
              },
            ],
          },
          condition: {
            tabIds: [-1],
            requestDomains: ['pximg.net', 'pixiv.net'],
            resourceTypes: allMediaTypes,
          },
        },
        {
          id: 9105,
          priority: 1,
          action: {
            type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
            requestHeaders: [
              {
                header: 'Referer',
                operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                value: 'https://weibo.com/',
              },
            ],
          },
          condition: {
            tabIds: [-1],
            requestDomains: ['sinaimg.cn', 'weibocdn.com'],
            resourceTypes: allMediaTypes,
          },
        },
      ],
    })
    .catch(() => {});
}
