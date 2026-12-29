import { seeded } from '@gp/game-sdk';
import { describe, expect, it, vi } from 'vitest';
import { BOTS } from './desk/bots.ts';
import { LANGS, LEVELS, type Base, type Desk, type Lang, type Level } from './desk/desk.ts';
import type { Part } from './desk/part.ts';

// The frame needs a browser. Here only the rules and the view are taken from each game.
vi.mock('./desk/desk.ts', async (real) => ({ ...(await real<typeof import('./desk/desk.ts')>()), desk: (game: unknown) => ({ default: game, css: '' }) }));
const modules = import.meta.glob<{ default: Desk<Base> }>('./*/main.ts');
/** What a careful player should reach on the easy level: points, or for wins a share of the games. The second value is what random taps may reach. */
const REACH: Record<string, [careful: number, wild: number]> = {
  'five-dice': [150, 140], 'pig-dice': [0.45, 0.6], 'shut-the-box': [120, 160], 'ten-thousand': [0.45, 0.4], 'snakes-and-ladders': [0.6, 0.75], ludo: [0.55, 0.7], dominoes: [0.5, 0.65],
  'word-guess': [5, 3], 'five-letters': [0.9, 0.1], 'letter-mix': [100, 40], 'proverb-order': [60, 25], 'make-24': [8, 4], 'sum-ten': [50, 60], 'math-sprint': [400, 300], 'cross-math': [1, 1], 'number-pyramid': [1, 0], 'magic-square': [1, 1], 'number-hunt': [1, 1], 'next-number': [100, 90],
  'steps-back': [10, 12], 'odd-one-out': [20, 8], 'color-words': [300, 80], 'number-memory': [8, 2], 'tile-memory': [100, 30], 'reaction-lights': [2500, 2500], 'quick-count': [40, 40],
};
const flat = (parts: Part[]): Part[] => parts.flatMap((p) => [p, ...flat(p.kids ?? [])]);
const T = 1 / 30;

function play(game: Desk<Base>, level: Level, lang: Lang, seed: number, seconds: number, every: number, next: (s: Base, buttons: string[], random: () => number) => string | undefined) {
  const random = seeded(seed * 131);
  const words = game.words?.[lang] ?? {};
  const s = game.make(random, level, lang);
  let time = 0;
  const look = () => {
    const parts = flat(game.view(s, words, lang));
    const text = JSON.stringify(parts);
    if (/undefined|NaN/.test(text)) throw new Error(`broken view: ${text.match(/.{60}(undefined|NaN).{40}/)?.[0]}`);
    // Texts that are missing in a language end up as parts without anything in them.
    for (const p of parts) if ('t' in p && p.t === undefined && !p.kids && !p.svg) throw new Error(`no text: ${JSON.stringify(p)}`);
    return parts.filter((p) => p.act && !p.off).map((p) => p.act!);
  };
  for (let k = 0; time < seconds && !s.over; k++) {
    if (k % every === 0) {
      const name = next(s, look(), random);
      if (name) game.act(s, name, random, lang);
    }
    time += T;
    if (!s.over) game.tick?.(s, T, random, lang);
    s.noise = [];
    if (!Number.isFinite(s.score)) throw new Error('score is not a number');
  }
  look();
  game.stats?.(s, words);
  if (/undefined|NaN/.test(game.detail?.(s, words) ?? '')) throw new Error('broken detail');
  expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  return { s, time };
}
const value = (game: Desk<Base>, s: Base) => (game.unit === 'streak' || game.unit === 'time' ? Number(!!s.won) : s.score);

describe.each(Object.keys(REACH))('%s', (slug) => {
  const load = async () => (await modules[`./${slug}/main.ts`]()).default;
  it('has the same texts in every language', async () => {
    const { words } = await load();
    if (words) for (const lang of LANGS) {
      expect(Object.keys(words[lang]).sort(), lang).toEqual(Object.keys(words.en).sort());
      expect(Object.values(words[lang]).every(Boolean), lang).toBe(true);
    }
  });
  it('rewards a careful player', async () => {
    const game = await load();
    const [careful, wild] = REACH[slug];
    const many = game.unit === 'streak' ? 60 : 10;
    const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
    const good = Array.from({ length: many }, (_, i) => {
      const note = {};
      const lang = LANGS[i % 5];
      return play(game, 'easy', lang, i + 1, 2400, 12, (s) => BOTS[slug](s, lang, note));
    });
    const poor = Array.from({ length: many }, (_, i) => play(game, 'easy', LANGS[i % 5], i + 1, 2400, 12, (_, b, random) => b[Math.floor(random() * b.length)]));
    const [a, b] = [mean(good.map((r) => value(game, r.s))), mean(poor.map((r) => value(game, r.s)))];
    const about = `${slug} careful ${a.toFixed(2)} in ${mean(good.map((r) => r.time)).toFixed(0)}s, wild ${b.toFixed(2)} in ${mean(poor.map((r) => r.time)).toFixed(0)}s`;
    expect.soft(good.every((r) => r.s.over), `${about} ends`).toBe(true);
    expect.soft(a, about).toBeGreaterThanOrEqual(careful);
    expect.soft(b, about).toBeLessThanOrEqual(wild);
  });
  it('survives wild taps in every level and language', async () => {
    const game = await load();
    for (const level of game.levels ? LEVELS : (['easy'] as Level[])) for (const lang of LANGS) play(game, level, lang, 7, 150, 5, (_, b, random) => (random() < 0.1 ? ['roll', 'next', 'drop~', 'back', 'd9', 'c99', 'e0', 'h30', 'x'][Math.floor(random() * 9)] : b[Math.floor(random() * b.length)]));
  });
});
