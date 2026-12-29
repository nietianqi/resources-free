import { seeded } from '@gp/game-sdk';
import { describe, expect, test, vi } from 'vitest';
import type { Level, Sketch, Touch } from './sketch/sketch.ts';

// The board needs a browser, so the tests look at what a game hands to it.
vi.mock('./sketch/sketch.ts', () => ({ sketch: (game: unknown) => ({ default: game, css: '' }) }));

const GAMES = ['loop-fence', 'pearl-loop', 'island-bridges', 'connect-pairs', 'rectangle-rooms', 'domino-hunt', 'star-galaxies', 'train-tracks', 'slant-lines', 'magnet-grid', 'car-exit', 'klotski', 'untangle', 'one-stroke', 'tower-of-hanoi', 'knights-tour', 'light-switches', 'laser-mirrors', 'jigsaw-picture', 'shape-fill', 'ice-slide', 'maze', 'arrow-escape', 'frog-swap', 'turning-squares', 'row-shift', 'rolling-block', 'picture-swap'];
const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const load = async (slug: string) => (await import(`./${slug}/main.ts`)).default as Sketch<unknown>;
const touch = (x: number, y: number, more: Partial<Touch> = {}): Touch => ({ phase: 'down', x, y, x0: x, y0: y, first: [], far: false, cross: false, ...more });

describe.each(GAMES)('%s', (slug) => {
  test.each(LEVELS)('%s puzzles can be solved with hints only', { timeout: 60000 }, async (level) => {
    const game = await load(slug);
    for (let seed = 1; seed <= 6; seed++) {
      const random = seeded(seed * 31);
      const p = game.make(level, random);
      expect(JSON.parse(JSON.stringify(p))).toEqual(p);
      let s = game.open(p);
      expect(game.solved(p, s)).toBe(false);
      let steps = 0;
      while (!game.solved(p, s)) {
        const next: number[] | null = game.hint!(p, s, random);
        expect(next, `${slug} ${level} ${seed} step ${steps}`).not.toBeNull();
        s = next!;
        expect(s.every(Number.isFinite)).toBe(true);
        if (++steps > 400) throw new Error(`${slug} ${level} ${seed}: hints lead nowhere`);
      }
      const picture = game.draw(p, s, null);
      expect(picture).not.toMatch(/NaN|undefined|null|Infinity/);
    }
  });

  test('no touch or key breaks the board', { timeout: 60000 }, async () => {
    const game = await load(slug);
    for (const level of LEVELS) {
      const random = seeded(5);
      const p = game.make(level, random);
      let s = game.open(p);
      const [w, h] = game.size(p);
      for (let k = 0; k < 60; k++) {
        const [x0, y0] = [random() * w * 1.1 - w * 0.05, random() * h * 1.1 - h * 0.05];
        const [x1, y1] = random() < 0.5 ? [x0, y0] : [random() * w, random() * h];
        const first = [...s];
        const cross = random() < 0.2;
        for (let n = 0; n <= 12; n++) {
          const at = touch(x0 + ((x1 - x0) * n) / 11, y0 + ((y1 - y0) * n) / 11, { phase: n === 0 ? 'down' : n === 12 ? 'up' : 'move', x0, y0, first, cross, far: n > 0 && (x0 !== x1 || y0 !== y1) });
          s = game.act(p, s, at) ?? s;
          expect(s.every(Number.isFinite)).toBe(true);
          if (n % 6 === 0) expect(game.draw(p, s, at)).not.toMatch(/NaN|undefined|Infinity/);
        }
        if (game.key) s = game.key(p, s, ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', '1', '2', '3', 'x'][Math.floor(random() * 8)]) ?? s;
        if (game.solved(p, s)) s = game.open(p);
      }
      // Whatever was done, hints still lead to the end.
      for (let k = 0; k < 500 && !game.solved(p, s); k++) s = game.hint!(p, s, random) ?? s;
      expect(game.solved(p, s), `${slug} ${level}`).toBe(true);
    }
  });
});
