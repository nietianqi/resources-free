import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { showGameAd } from './ads.ts';

vi.mock('../config/ads.ts', () => ({ ads: { client: 'test', h5: true } }));

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('does not show a rewarded ad without a player choice', async () => {
  const adBreak = vi.fn();
  vi.stubGlobal('window', { adBreak });
  expect(await showGameAd('rewarded', 'test')).toBe(false);
  expect(adBreak).not.toHaveBeenCalled();
});

it('continues if the provider throws or never responds, including after beforeAd', async () => {
  vi.stubGlobal('window', { adBreak: () => { throw Error('blocked'); } });
  expect(await showGameAd('interstitial', 'test')).toBe(false);
  vi.stubGlobal('window', { adBreak: vi.fn() });
  const pending = showGameAd('interstitial', 'test');
  vi.advanceTimersByTime(4000);
  expect(await pending).toBe(false);
  vi.stubGlobal('window', { adBreak: (cb: { beforeAd(): void }) => cb.beforeAd() });
  const viewing = showGameAd('interstitial', 'test');
  expect(await showGameAd('interstitial', 'second')).toBe(false);
  vi.advanceTimersByTime(120_000);
  expect(await viewing).toBe(false);
});

it('returns true only for a completed break', async () => {
  vi.stubGlobal('window', { adBreak: (cb: { adBreakDone(info: object): void }) => cb.adBreakDone({ breakStatus: 'viewed' }) });
  expect(await showGameAd('interstitial', 'test')).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});
