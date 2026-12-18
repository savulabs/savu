import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  decrementActiveTasks,
  getActiveTasks,
  incrementActiveTasks,
  resetToolbarBadgeOnStartup,
  tabDomCounts,
} from '../../background/progress';

describe('toolbar badge lifecycle & race safety', () => {
  let pendingQueries: Array<(tabs: Array<{ id?: number }>) => void> = [];
  let setBadgeTextCalls: Array<{ tabId?: number; text: string }> = [];
  let setBadgeColorCalls: Array<{ tabId?: number; color: string }> = [];

  beforeEach(() => {
    pendingQueries = [];
    setBadgeTextCalls = [];
    setBadgeColorCalls = [];
    tabDomCounts.clear();

    vi.stubGlobal('chrome', {
      tabs: {
        query: vi.fn((_q: unknown, cb: (tabs: Array<{ id?: number }>) => void) => {
          pendingQueries.push(cb);
        }),
      },
      action: {
        setBadgeText: vi.fn((opts: { tabId?: number; text: string }) => {
          setBadgeTextCalls.push(opts);
          return Promise.resolve();
        }),
        setBadgeBackgroundColor: vi.fn((opts: { tabId?: number; color: string }) => {
          setBadgeColorCalls.push(opts);
          return Promise.resolve();
        }),
      },
    });
    resetToolbarBadgeOnStartup();
    pendingQueries.length = 0;
    setBadgeTextCalls.length = 0;
    setBadgeColorCalls.length = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prevents a stale async increment tabs.query callback from overwriting cleared badge after fast task finishes', () => {
    tabDomCounts.set(10, 5);

    // 1. Task starts -> schedules async tabs.query (#0) for "↓1"
    incrementActiveTasks();
    expect(getActiveTasks()).toBe(1);
    expect(pendingQueries).toHaveLength(1);

    // 2. Fast task completes BEFORE tabs.query (#0) returns -> clears global badge & schedules refresh (#1)
    decrementActiveTasks(false);
    expect(getActiveTasks()).toBe(0);
    expect(pendingQueries).toHaveLength(2);

    // 3. Flush refresh (#1) first, then flush stale increment (#0) LAST (worst-case race)
    pendingQueries[1]([{ id: 10 }]);
    pendingQueries[0]([{ id: 10 }]);

    const tab10Updates = setBadgeTextCalls.filter((c) => c.tabId === 10);
    expect(tab10Updates).toEqual([{ tabId: 10, text: '5' }]);
  });

  it('clears global badge and refreshes open tabs on Service Worker startup', () => {
    tabDomCounts.set(22, 3);
    incrementActiveTasks();
    expect(getActiveTasks()).toBe(1);

    setBadgeTextCalls.length = 0;
    pendingQueries.length = 0;

    resetToolbarBadgeOnStartup();
    expect(getActiveTasks()).toBe(0);
    expect(setBadgeTextCalls[0]).toEqual({ text: '' });

    pendingQueries[0]([{ id: 22 }]);
    expect(setBadgeTextCalls).toContainEqual({ tabId: 22, text: '3' });
  });
});
