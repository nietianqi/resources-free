import type { AdKind } from '@gp/game-sdk/protocol';
import { ads } from '../config/ads.ts';

let pending = false;

/** Only between levels. Rewarded ads require a separate, explicit player opt-in UI. */
export function showGameAd(kind: AdKind, name: string): Promise<boolean> {
  const adBreak = window.adBreak;
  if (kind !== 'interstitial' || !ads.client || !ads.h5 || !adBreak || pending) return Promise.resolve(false);
  pending = true;
  return new Promise((resolve) => {
    let done = false;
    const finish = (viewed: boolean) => {
      if (done) return;
      clearTimeout(timer);
      done = true;
      pending = false;
      resolve(viewed);
    };
    let timer = setTimeout(() => finish(false), 4000);
    try {
      adBreak({
        type: 'next',
        name,
        beforeAd: () => {
          if (done) return;
          clearTimeout(timer);
          timer = setTimeout(() => finish(false), 120_000);
        },
        adBreakDone: (info: { breakStatus?: string }) => finish(info?.breakStatus === 'viewed'),
      });
    } catch {
      finish(false);
    }
  });
}
