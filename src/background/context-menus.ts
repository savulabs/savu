import { resolveLocale, t, tr } from '../lib/i18n';
import { getRecords, getSettings, upsertRecord } from '../lib/storage';
import { activeProgress, verifiedContentTabs } from './progress';

export async function setupContextMenus(): Promise<void> {
  const settings = await getSettings();
  const locale = resolveLocale(settings.language);
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'savu-root',
      title: t(locale, 'ctx.root'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-save-media',
      parentId: 'savu-root',
      title: t(locale, 'ctx.saveMedia'),
      contexts: ['image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-quick-collect',
      parentId: 'savu-root',
      title: t(locale, 'ctx.quickCollect'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-save-html',
      parentId: 'savu-root',
      title: t(locale, 'ctx.saveHtml'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-screenshot-menu',
      parentId: 'savu-root',
      title: t(locale, 'ctx.screenshotMenu'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-capture-region',
      parentId: 'savu-screenshot-menu',
      title: t(locale, 'ctx.captureRegion'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-capture-visible',
      parentId: 'savu-screenshot-menu',
      title: t(locale, 'ctx.captureVisible'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-capture-fullpage',
      parentId: 'savu-screenshot-menu',
      title: t(locale, 'ctx.captureFullpage'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-open-sidepanel',
      parentId: 'savu-root',
      title: t(locale, 'ctx.openSidepanel'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-sep',
      parentId: 'savu-root',
      type: 'separator',
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-toggle-upload-intercept-page',
      parentId: 'savu-root',
      title: t(locale, 'ctx.toggleUploadInterceptPage'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-toggle-upload-intercept-host',
      parentId: 'savu-root',
      title: t(locale, 'ctx.toggleUploadInterceptHost'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-sep-2',
      parentId: 'savu-root',
      type: 'separator',
      contexts: ['page', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: 'savu-blacklist-host',
      parentId: 'savu-root',
      title: t(locale, 'ctx.blacklistHost'),
      contexts: ['page', 'image', 'video', 'audio'],
    });
  });
}

/**
 * Lazily injects the content script into a single active, non-discarded HTTP(S) tab
 * only if the current extension instance is not already running there.
 */
export async function ensureContentScriptOnTabIfNeeded(tabId: number): Promise<void> {
  if (!chrome.scripting?.executeScript || verifiedContentTabs.has(tabId)) return;
  try {
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (
      !tab ||
      tab.discarded ||
      tab.status === 'unloaded' ||
      !tab.url ||
      !/^https?:\/\//i.test(tab.url)
    ) {
      return;
    }
    try {
      const pong = await chrome.tabs.sendMessage(tabId, { type: 'SAVU_PING' });
      if (pong?.ok) {
        verifiedContentTabs.add(tabId);
        return;
      }
    } catch {
      // Content script from an older extension version (or not yet injected) — inject now
    }
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content-scripts/content.js'],
    });
    verifiedContentTabs.add(tabId);
  } catch {
    // Ignore restricted pages (Chrome Web Store, chrome://, etc.)
  }
}

export async function reinjectContentScriptIntoActiveTab(): Promise<void> {
  if (!chrome.scripting?.executeScript) return;
  try {
    const tabs = await chrome.tabs.query({
      active: true,
      discarded: false,
      url: ['http://*/*', 'https://*/*'],
    });
    await Promise.allSettled(
      tabs
        .filter((tab): tab is chrome.tabs.Tab & { id: number } => typeof tab.id === 'number')
        .map((tab) => ensureContentScriptOnTabIfNeeded(tab.id)),
    );
  } catch {
    // ignore restricted pages
  }
}

export async function cleanupStaleProcessingRecords(): Promise<void> {
  try {
    const records = await getRecords();
    const now = Date.now();
    const stale = records.filter(
      (r) => r.status === 'processing' && !activeProgress.has(r.id) && now - r.createdAt > 120_000,
    );
    for (const rec of stale) {
      rec.status = 'failed';
      rec.errorMessage = tr('rt.taskInterrupted');
      rec.finishedAt = now;
      await upsertRecord(rec);
    }
  } catch {
    // ignore
  }
}
