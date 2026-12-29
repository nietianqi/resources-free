import { seeded } from '@gp/game-sdk';
import { describe, expect, it, vi } from 'vitest';
import type { Action, Base, Level } from './action/action.ts';
import { BOTS } from './action/bots.ts';

// The frame needs a browser. Here only the rules and the drawing are taken from each game.
vi.mock('./action/action.ts', async (real) => ({ ...(await real<typeof import('./action/action.ts')>()), action: (game: unknown) => ({ default: game, css: '' }) }));
const modules = import.meta.glob<{ default: Action<Base> }>('./*/main.ts');
/** What a player without skill should not reach, and what a careful one should. */
const REACH: Record<string, [number, number]> = JSON.parse(import.meta.glob<string>('./action/reach.json', { query: '?raw', import: 'default', eager: true })['./action/reach.json']);
const canvas = () => {
  const bad: string[] = [];
  const g = new Proxy({}, {
    get: (_, name) => (...args: unknown[]) => {
      if (args.some((v) => typeof v === 'number' && !Number.isFinite(v))) bad.push(String(name));
      return { addColorStop() {}, width: 10 };
    },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
  return { g, bad };
};
const pad = () => ({ x: 0, y: 0, x0: 0, y0: 0, held: false, tap: false, release: false, left: false, right: false, up: false, down: false, fire: false, keys: [] as string[] });

function play(game: Action<Base>, level: Level, seed: number, seconds: number, act: (s: Base, p: ReturnType<typeof pad>, note: Record<string, unknown>, k: number) => void) {
  const random = seeded(seed * 77);
  const s = game.make(random, level);
  const p = pad();
  const note = {};
  const { g, bad } = canvas();
  let k = 0;
  for (; k < seconds * 120 && !s.over; k++) {
    if (k % 2 === 0) act(s, p, note, k);
    game.step(s, 1 / 120, p, random);
    p.tap = p.release = false;
    p.keys = [];
    s.noise = [];
    if (k % 97 === 0) game.draw(g, s, k / 120, p);
    if (!Number.isFinite(s.score)) throw new Error('score is not a number');
  }
  game.draw(g, s, k / 120, p);
  expect(bad).toEqual([]);
  return { s, seconds: k / 120 };
}

describe.each(Object.keys(BOTS))('%s', (slug) => {
  const [few, many] = REACH[slug];
  const load = async () => (await modules[`./${slug}/main.ts`]()).default;
  it('rewards a careful player', async () => {
    const game = await load();
    const runs = Array.from({ length: 6 }, (_, i) => play(game, 'easy', i + 1, slug === 'paddle-duel' ? 260 : 150, (s, p, note) => BOTS[slug](s, p, note)));
    const value = (r: (typeof runs)[0]) => (game.streak ? Number(!!r.s.won) : r.s.score);
    const mean = runs.reduce((sum, r) => sum + value(r), 0) / runs.length;
    const idle = Array.from({ length: 6 }, (_, i) => play(game, 'easy', i + 1, 150, () => {}));
    const none = idle.reduce((sum, r) => sum + value(r), 0) / idle.length;
    expect.soft(mean, `${slug} careful ${runs.map((r) => `${value(r)}/${r.seconds.toFixed(0)}s`)} idle ${none}`).toBeGreaterThanOrEqual(many);
    expect.soft(none).toBeLessThanOrEqual(few);
  });
  it('survives wild fingers and keys', async () => {
    const game = await load();
    for (const level of (game.levels ? ['easy', 'medium', 'hard'] : ['easy']) as Level[]) for (let seed = 1; seed <= 3; seed++) {
      const random = seeded(seed);
      play(game, level, seed, 60, (_, p, __, k) => {
        if (k % 8) return;
        Object.assign(p, { x: random() * game.width * 1.2 - 20, y: random() * game.height * 1.2 - 20, left: random() < 0.3, right: random() < 0.3, up: random() < 0.3, down: random() < 0.3, fire: random() < 0.4 });
        const held = random() < 0.5;
        if (held && !p.held) Object.assign(p, { tap: true, x0: p.x, y0: p.y });
        if (!held && p.held) p.release = true;
        p.held = held;
        if (random() < 0.3) p.keys.push(['Space', 'ArrowUp', 'ArrowLeft', 'KeyD', 'KeyJ', 'Enter'][Math.floor(random() * 6)]);
      });
    }
  });
});
