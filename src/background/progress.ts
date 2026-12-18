import { normalizeMediaUrl } from '../lib/filename';
import { tr } from '../lib/i18n';
import { getSniffedCandidatesForTab } from '../lib/media/media-sniffer';
import type { SaveProgressInfo } from '../lib/types';

let activeTasks = 0;
let badgeGeneration = 0;
let errorFlashTimer: ReturnType<typeof setTimeout> | null = null;

export const activeProgress = new Map<string, SaveProgressInfo>();
export const progressOriginTab = new Map<string, number>();
export const tabDomCounts = new Map<number, number>();
export const tabDomMediaUrls = new Map<number, Set<string>>();
export const tabSidepanelCountOverride = new Map<number, number>();
export const verifiedContentTabs = new Set<number>();

const taskAbortControllers = new Map<string, AbortController>();
const taskDownloadIds = new Map<string, number>();
const cancelledRecordIds = new Set<string>();

export const TASK_CANCELLED_CODE = 'SAVU_TASK_CANCELLED';

export function createTaskCancelledError(): Error {
  const err = new DOMException(tr('rt.taskCancelled'), 'AbortError');
  (err as unknown as { savuCancelled?: boolean }).savuCancelled = true;
  return err;
}

export function isAbortError(err: unknown): boolean {
  if (!err) return false;
  if ((err as { savuCancelled?: boolean }).savuCancelled) return true;
  if (err instanceof DOMException && err.name === 'AbortError') return true;
  if (err instanceof Error) {
    return (
      err.name === 'AbortError' ||
      err.message.includes(TASK_CANCELLED_CODE) ||
      err.message === 'USER_CANCELED'
    );
  }
  return String(err).includes(TASK_CANCELLED_CODE);
}

export function registerTaskAbort(recordId: string): AbortController {
  cancelledRecordIds.delete(recordId);
  const ac = new AbortController();
  taskAbortControllers.set(recordId, ac);
  return ac;
}

export function registerTaskDownloadId(recordId: string, downloadId: number): void {
  if (cancelledRecordIds.has(recordId)) {
    chrome.downloads.cancel(downloadId, () => {});
    return;
  }
  taskDownloadIds.set(recordId, downloadId);
}

export function unregisterTaskAbort(recordId: string): void {
  taskAbortControllers.delete(recordId);
  taskDownloadIds.delete(recordId);
  setTimeout(() => {
    cancelledRecordIds.delete(recordId);
  }, 5000);
}

export function isTaskCancelled(recordId: string): boolean {
  return cancelledRecordIds.has(recordId) || Boolean(taskAbortControllers.get(recordId)?.signal.aborted);
}

export async function cancelTask(recordId: string): Promise<boolean> {
  const existingProgress = activeProgress.get(recordId);
  const controller = taskAbortControllers.get(recordId);
  const dlId = taskDownloadIds.get(recordId);
  const hasTrackedTask = Boolean(controller || dlId !== undefined || existingProgress);

  cancelledRecordIds.add(recordId);
  if (controller && !controller.signal.aborted) {
    controller.abort(createTaskCancelledError());
  }
  if (dlId !== undefined) {
    chrome.downloads.cancel(dlId, () => {});
    taskDownloadIds.delete(recordId);
  }
  // Notify offscreen document if this task is running HLS/DASH remux or blob fetch there
  chrome.runtime
    .sendMessage({ type: 'OFFSCREEN_CANCEL_TASK', recordId })
    .catch(() => {});

  if (existingProgress) {
    emitProgress({
      ...existingProgress,
      stage: 'cancelled',
      stageLabel: tr('rt.taskCancelled'),
      percent: existingProgress.percent,
      updatedAt: Date.now(),
    });
  }
  return hasTrackedTask;
}

export function getActiveTasks(): number {
  return activeTasks;
}

export function incrementActiveTasks(): void {
  activeTasks++;
  updateToolbarBadge();
}

export function decrementActiveTasks(errorFlash = false): void {
  activeTasks = Math.max(0, activeTasks - 1);
  updateToolbarBadge(errorFlash);
}

export function refreshTabResourceBadge(tabId: number): void {
  if (activeTasks > 0) return;
  let total: number;
  if (tabSidepanelCountOverride.has(tabId)) {
    total = tabSidepanelCountOverride.get(tabId) ?? 0;
  } else {
    const domCount = tabDomCounts.get(tabId) ?? 0;
    const domUrls = tabDomMediaUrls.get(tabId);
    const sniffed = getSniffedCandidatesForTab(tabId);
    let uniqueSniffCount = 0;
    const seenSniff = new Set<string>();
    for (const c of sniffed) {
      const key = normalizeMediaUrl(c.url);
      if (seenSniff.has(key)) continue;
      seenSniff.add(key);
      if (domUrls && domUrls.has(key)) continue;
      uniqueSniffCount++;
    }
    total = domCount + uniqueSniffCount;
  }
  const text = total <= 0 ? '' : total > 99 ? '99+' : String(total);
  chrome.action.setBadgeBackgroundColor({ tabId, color: '#176249' }).catch(() => {});
  chrome.action.setBadgeText({ tabId, text }).catch(() => {});
}

export function refreshAllOpenTabBadges(expectedGen?: number): void {
  const gen = expectedGen ?? badgeGeneration;
  chrome.tabs.query({}, (tabs) => {
    if (gen !== badgeGeneration || activeTasks > 0) return;
    for (const tab of tabs) {
      if (typeof tab.id === 'number') {
        refreshTabResourceBadge(tab.id);
      }
    }
  });
}

export function resetToolbarBadgeOnStartup(): void {
  activeTasks = 0;
  badgeGeneration++;
  if (errorFlashTimer !== null) {
    clearTimeout(errorFlashTimer);
    errorFlashTimer = null;
  }
  const gen = badgeGeneration;
  chrome.action.setBadgeText({ text: '' }).catch(() => {});
  refreshAllOpenTabBadges(gen);
}

export function emitProgress(info: SaveProgressInfo): void {
  // Ignore stale in-flight progress ticks arriving right after a user cancelled the task
  if (cancelledRecordIds.has(info.recordId) && info.stage !== 'cancelled') {
    return;
  }
  activeProgress.set(info.recordId, info);
  chrome.runtime
    .sendMessage({ type: 'SAVU_PROGRESS_UPDATE', payload: info })
    .catch(() => {});
  const tabId = progressOriginTab.get(info.recordId);
  if (tabId !== undefined) {
    chrome.tabs
      .sendMessage(tabId, { type: 'SAVU_PROGRESS_UPDATE', payload: info })
      .catch(() => {});
  }
  if (info.stage === 'completed' || info.stage === 'failed' || info.stage === 'cancelled') {
    setTimeout(() => {
      activeProgress.delete(info.recordId);
      progressOriginTab.delete(info.recordId);
    }, 2200);
  }
}

export function setBadgeOnAllTabs(text: string, color: string, expectedGen?: number): void {
  const gen = expectedGen ?? badgeGeneration;
  chrome.action.setBadgeBackgroundColor({ color }).catch(() => {});
  chrome.action.setBadgeText({ text }).catch(() => {});
  chrome.tabs.query({}, (tabs) => {
    // Guard against stale async callbacks overwriting a newer cleared/updated badge state
    if (gen !== badgeGeneration) return;
    for (const tab of tabs) {
      if (typeof tab.id === 'number') {
        chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color }).catch(() => {});
        chrome.action.setBadgeText({ tabId: tab.id, text }).catch(() => {});
      }
    }
  });
}

export function updateToolbarBadge(errorFlash = false): void {
  badgeGeneration++;
  const gen = badgeGeneration;
  if (errorFlashTimer !== null) {
    clearTimeout(errorFlashTimer);
    errorFlashTimer = null;
  }
  if (activeTasks > 0) {
    setBadgeOnAllTabs(`↓${activeTasks}`, '#0f766e', gen);
    return;
  }
  if (errorFlash) {
    setBadgeOnAllTabs('!', '#b91c1c', gen);
    errorFlashTimer = setTimeout(() => {
      errorFlashTimer = null;
      if (activeTasks === 0 && gen === badgeGeneration) {
        badgeGeneration++;
        const nextGen = badgeGeneration;
        chrome.action.setBadgeText({ text: '' }).catch(() => {});
        refreshAllOpenTabBadges(nextGen);
      }
    }, 3500);
    return;
  }
  chrome.action.setBadgeText({ text: '' }).catch(() => {});
  refreshAllOpenTabBadges(gen);
}
