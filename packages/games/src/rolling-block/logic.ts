import type { Random } from '@gp/game-sdk';
import { until } from '../puzzle/solver.ts';
import { shortest, spread } from '../sketch/search.ts';
import type { Level } from '../sketch/sketch.ts';

/** A block of 1 x 1 x 2. The state is its first square and 0 standing, 1 lying to the right, 2 lying down. */
export interface Puzzle { w: number; h: number; floor: boolean[]; start: number; goal: number; steps: number }
export const LEVELS: Record<Level, { w: number; h: number; steps: [number, number] }> = { easy: { w: 7, h: 7, steps: [7, 12] }, medium: { w: 9, h: 9, steps: [14, 22] }, hard: { w: 10, h: 11, steps: [20, 60] } };
export const under = (p: Pick<Puzzle, 'w'>, [at, lie]: number[]): number[] => (lie === 1 ? [at, at + 1] : lie === 2 ? [at, at + p.w] : [at]);
/** 0 up, 1 right, 2 down, 3 left. Null when the block would leave the floor. */
export function roll(p: Pick<Puzzle, 'w' | 'h' | 'floor'>, [at, lie]: number[], dir: number): number[] | null {
  const [x, y] = [at % p.w, Math.floor(at / p.w)];
  const [nx, ny, nl] = [
    [[x, y - 2, 2], [x, y - 1, 1], [x, y - 1, 0]],
    [[x + 1, y, 1], [x + 2, y, 0], [x + 1, y, 2]],
    [[x, y + 1, 2], [x, y + 1, 1], [x, y + 2, 0]],
    [[x - 2, y, 1], [x - 1, y, 0], [x - 1, y, 2]],
  ][dir][lie];
  const cells = [[nx, ny], ...(nl === 1 ? [[nx + 1, ny]] : nl === 2 ? [[nx, ny + 1]] : [])];
  return cells.every(([a, b]) => a >= 0 && b >= 0 && a < p.w && b < p.h && p.floor[b * p.w + a]) ? [ny * p.w + nx, nl] : null;
}
const next = (p: Pick<Puzzle, 'w' | 'h' | 'floor'>) => (s: number[]): number[][] => [0, 1, 2, 3].flatMap((dir) => {
  const to = roll(p, s, dir);
  return to ? [to] : [];
});
export const solved = (p: Puzzle, s: number[]): boolean => s[0] === p.goal && s[1] === 0;
export const solve = (p: Puzzle, s: number[]): number[][] | null => shortest(s, String, next(p), (v) => solved(p, v));
export function make(level: Level, random: Random): Puzzle {
  const { w, h, steps } = LEVELS[level];
  return until(() => {
    // The floor is made of some small rectangles that lie over each other.
    const floor = Array<boolean>(w * h).fill(false);
    let [cx, cy] = [Math.floor(random() * (w - 2)), Math.floor(random() * (h - 2))];
    const start = cy * w + cx;
    for (let k = 0; k < (w * h) / 9; k++) {
      const [rw, rh] = random() < 0.5 ? [2 + Math.floor(random() * 3), 1 + Math.floor(random() * 2)] : [1 + Math.floor(random() * 2), 2 + Math.floor(random() * 3)];
      const [x, y] = [Math.max(0, Math.min(w - rw, cx - Math.floor(random() * rw))), Math.max(0, Math.min(h - rh, cy - Math.floor(random() * rh)))];
      for (let b = y; b < y + rh; b++) for (let a = x; a < x + rw; a++) floor[b * w + a] = true;
      [cx, cy] = [x + Math.floor(random() * rw), y + Math.floor(random() * rh)];
    }
    const base = { w, h, floor };
    const reached = spread([start, 0], String, next(base)).filter(({ s }) => s[1] === 0);
    const far = reached.at(-1)!;
    if (far.steps < steps[0] || far.steps > steps[1]) return null;
    // Floor that the block can never touch is left out.
    const used = new Set(spread([start, 0], String, next(base)).flatMap(({ s }) => under(base, s)));
    // The rest is cut to size, so that the board fills the screen.
    const [xs, ys] = [[...used].map((i) => i % w), [...used].map((i) => Math.floor(i / w))];
    const [x, y] = [Math.min(...xs), Math.min(...ys)];
    const [cw, ch] = [Math.max(...xs) - x + 1, Math.max(...ys) - y + 1];
    const at = (i: number) => (Math.floor(i / w) - y) * cw + (i % w) - x;
    return { w: cw, h: ch, floor: Array.from({ length: cw * ch }, (_, i) => used.has((Math.floor(i / cw) + y) * w + (i % cw) + x)), start: at(start), goal: at(far.s[0]), steps: far.steps };
  }, 20000);
}
