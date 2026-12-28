import { boot, type ScoreOrder } from '@gp/game-sdk';

import { mains } from './mains.ts';

export function run(slug: string, scoreOrder: ScoreOrder, root: HTMLElement, titles: Record<string, string>): Promise<void> {
  const load = mains[`./${slug}/main.ts`];
  if (!load) throw new Error(`Unknown game: ${slug}`);
  return boot(slug, scoreOrder, root, titles, load);
}
