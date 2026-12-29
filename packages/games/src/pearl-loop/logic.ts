import type { Random } from '@gp/game-sdk';
import { thin, until, type Check } from '../puzzle/solver.ts';
import { between, crossed, loops, net, oneLoop, randomLoop, type Net } from '../sketch/edges.ts';
import type { Level } from '../sketch/sketch.ts';

/** 1 is a white pearl: straight on, with a turn right before or after. 2 is a black one: a turn, with straight lines on both sides. */
export interface Puzzle { size: number; pearl: number[]; solution: number[] }
export const LEVELS: Record<Level, { size: number; pearls: number }> = { easy: { size: 6, pearls: 9 }, medium: { size: 7, pearls: 11 }, hard: { size: 8, pearls: 12 } };
export const grid = (size: number): Net => net(size, size);
const STEPS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** Which pearl would fit on point `i` of a loop: 0 when none does. */
export function pearlAt(g: Net, on: ArrayLike<number>, i: number): number {
  const lines = around(g, i);
  const used = [0, 1, 2, 3].filter((d) => lines[d][0] >= 0 && on[lines[d][0]] === 1);
  if (used.length !== 2) return 0;
  const goesOn = (d: number) => lines[d][1] >= 0 && on[lines[d][1]] === 1;
  if (used[0] >> 1 === used[1] >> 1) return used.every(goesOn) ? 0 : 1;
  return used.every(goesOn) ? 2 : 0;
}
/** For each direction the line that leaves a point and the one straight behind it. */
function around(g: Net, i: number): [number, number][] {
  const [x, y] = [i % g.w, Math.floor(i / g.w)];
  const inside = (a: number, b: number) => a >= 0 && b >= 0 && a < g.w && b < g.h;
  return STEPS.map(([dx, dy]) => {
    if (!inside(x + dx, y + dy)) return [-1, -1];
    const next = i + dx + dy * g.w;
    return [between(g, i, next), inside(x + 2 * dx, y + 2 * dy) ? between(g, next, next + dx + dy * g.w) : -1];
  });
}
/** Tries every way the loop can pass the pearl. */
export function pearlCheck(g: Net, i: number, kind: number): Check {
  const lines = around(g, i);
  const cells = [...new Set(lines.flat().filter((e) => e >= 0))];
  const near = lines.map(([e]) => e).filter((e) => e >= 0);
  const pairs: [number, number][] = kind === 1 ? [[0, 1], [2, 3]] : [[0, 2], [0, 3], [1, 2], [1, 3]];
  return {
    cells,
    ok(on) {
      const may = (e: number, v: number) => (e < 0 ? v === 0 : on[e] < 0 || on[e] === v);
      return pairs.some(([a, b]) => {
        const [first, second] = [lines[a], lines[b]];
        if (!may(first[0], 1) || !may(second[0], 1) || near.some((e) => e !== first[0] && e !== second[0] && !may(e, 0))) return false;
        return kind === 1 ? may(first[1], 0) || may(second[1], 0) : may(first[1], 1) && may(second[1], 1);
      });
    },
  };
}
export const answers = (size: number, pearl: number[], budget: number): number[][] | null => {
  const g = grid(size);
  return loops(g, pearl.flatMap((kind, i) => (kind ? [crossed(g, i), pearlCheck(g, i, kind)] : [])), budget);
};
export function make(level: Level, random: Random): Puzzle {
  const { size, pearls } = LEVELS[level];
  const g = grid(size);
  return until(() => {
    const solution = randomLoop(g, 0.5 + random() * 0.12, random);
    const all = g.of.map((_, i) => pearlAt(g, solution, i));
    const show = (kept: number[]) => {
      const set = new Set(kept);
      return all.map((kind, i) => (set.has(i) ? kind : 0));
    };
    const works = (kept: number[]) => answers(size, show(kept), 200)?.length === 1;
    const places = all.flatMap((kind, i) => (kind ? [i] : []));
    // Loops with few places for pearls have many answers, so they are not worth a long look.
    if (places.length < size * 2 || !works(places)) return null;
    return { size, pearl: show(thin(places, works, random, pearls)), solution };
  }, 20000);
}
export const solved = (p: Puzzle, s: number[]): boolean => {
  const g = grid(p.size);
  return oneLoop(g, s) && p.pearl.every((kind, i) => !kind || pearlAt(g, s, i) === kind);
};
