import { tr } from '../i18n';

/**
 * Shared OAuth 2.0 + PKCE helpers for all browser-side cloud drive providers.
 */
export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function generateRandomToken(byteLen = 48): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export async function computeS256Challenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(new Uint8Array(digest));
}

export interface LaunchAuthViaTabOptions {
  authUrl: string;
  redirectUri: string;
  providerName: string;
  /** Optional webRequest URL patterns to watch redirects on (defaults to `[redirectUri + '*']`) */
  redirectFilterUrls?: string[];
  /**
   * Whether `webRequest.onBeforeRequest` may finalize the flow.
   * Keep `true` for Authorization Code (`?code=...`), set `false` for Implicit Grant (`#access_token=...`)
   * because Chromium strips `#fragment` from `onBeforeRequest.url`.
   */
  allowBeforeRequest?: boolean;
  /** Custom matcher to verify the redirected URL contains the expected auth payload */
  matchUrl?: (url: string) => boolean;
}

/**
 * Opens an interactive browser tab for OAuth 2.0 login and resolves as soon as the provider
 * redirects back to `redirectUri` (auto-closing the auth tab on success, error, or timeout).
 */
export async function launchAuthViaTab(opts: LaunchAuthViaTabOptions): Promise<string> {
  const {
    authUrl,
    redirectUri,
    providerName,
    redirectFilterUrls,
    allowBeforeRequest = true,
    matchUrl = (url: string) => url.startsWith(redirectUri),
  } = opts;

  return new Promise((resolve, reject) => {
    let settled = false;
    let authTabId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const cleanup = () => {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      chrome.webRequest?.onBeforeRedirect?.removeListener(onBeforeRedirect);
      chrome.webRequest?.onBeforeRequest?.removeListener(onBeforeRequest);
      chrome.tabs.onUpdated.removeListener(onTabUpdated);
      chrome.tabs.onRemoved.removeListener(onTabRemoved);
    };

    const finishSuccess = (url: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (authTabId !== undefined) chrome.tabs.remove(authTabId).catch(() => {});
      resolve(url);
    };

    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (authTabId !== undefined) chrome.tabs.remove(authTabId).catch(() => {});
      reject(err);
    };

    const onBeforeRedirect = (details: chrome.webRequest.OnBeforeRedirectDetails) => {
      if (authTabId !== undefined && details.tabId !== authTabId) return;
      if (details.redirectUrl && matchUrl(details.redirectUrl)) {
        finishSuccess(details.redirectUrl);
      }
    };

    const onBeforeRequest = (
      details: chrome.webRequest.OnBeforeRequestDetails,
    ): chrome.webRequest.BlockingResponse | undefined => {
      if (!allowBeforeRequest) return undefined;
      if (authTabId !== undefined && details.tabId !== authTabId) return undefined;
      if (details.url && matchUrl(details.url)) {
        finishSuccess(details.url);
      }
      return undefined;
    };

    const onTabUpdated = (tabId: number, changeInfo: { url?: string }, tab: chrome.tabs.Tab) => {
      if (authTabId === undefined || tabId !== authTabId) return;
      const url = changeInfo.url || tab.url;
      if (url && matchUrl(url)) {
        finishSuccess(url);
      }
    };

    const onTabRemoved = (tabId: number) => {
      if (authTabId !== undefined && tabId === authTabId && !settled) {
        settled = true;
        cleanup();
        reject(new Error(tr('rt.cloudAuthCanceled', { name: providerName })));
      }
    };

    try {
      chrome.webRequest?.onBeforeRedirect?.addListener(onBeforeRedirect, {
        urls: redirectFilterUrls ?? ['https://*/*'],
        types: ['main_frame'],
      });
      if (allowBeforeRequest) {
        chrome.webRequest?.onBeforeRequest?.addListener(onBeforeRequest, {
          urls: [`${redirectUri}*`],
          types: ['main_frame'],
        });
      }
    } catch {
      // Fallback to tabs.onUpdated only
    }

    chrome.tabs.onUpdated.addListener(onTabUpdated);
    chrome.tabs.onRemoved.addListener(onTabRemoved);

    timeoutId = setTimeout(() => {
      finishError(new Error(tr('rt.cloudAuthTimeout', { name: providerName })));
    }, 5 * 60 * 1000);

    chrome.tabs
      .create({ url: authUrl, active: true })
      .then((tab) => {
        if (!tab.id) {
          finishError(new Error(tr('rt.cloudAuthOpenFailed', { name: providerName })));
          return;
        }
        authTabId = tab.id;
      })
      .catch((err) => {
        finishError(err instanceof Error ? err : new Error(String(err)));
      });
  });
}
