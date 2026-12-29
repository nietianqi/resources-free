import { shuffle, type Random } from '@gp/game-sdk';
import { until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** Directions: 0 right, 1 down, 2 left, 3 up. A mirror is 0 for / and 1 for \. */
export interface Puzzle { size: number; mirrors: number[]; walls: number[]; lamps: { at: number; dir: number }[]; gems: number[]; solution: number[]; start: number[] }
export const LEVELS: Record<Level, { size: number; mirrors: number; walls: number; lamps: number; gems: number; bends: number }> = {
  easy: { size: 6, mirrors: 7, walls: 3, lamps: 1, gems: 3, bends: 4 }, medium: { size: 8, mirrors: 14, walls: 6, lamps: 2, gems: 6, bends: 8 }, hard: { size: 10, mirrors: 24, walls: 10, lamps: 3, gems: 8, bends: 8 },
};
export const STEP = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** The squares a beam passes, in order, up to a wall, a lamp or the edge. */
export function beam(p: Pick<Puzzle, 'size' | 'mirrors' | 'walls' | 'lamps'>, s: ArrayLike<number>, lamp: number): number[] {
  let { at, dir } = p.lamps[lamp];
  const out = [at];
  for (let n = 0; n < p.size ** 2 * 4; n++) {
    const [x, y] = [(at % p.size) + STEP[dir][0], Math.floor(at / p.size) + STEP[dir][1]];
    if (x < 0 || y < 0 || x >= p.size || y >= p.size) break;
    at = y * p.size + x;
    if (p.walls.includes(at) || p.lamps.some((l) => l.at === at)) break;
    out.push(at);
    const k = p.mirrors.indexOf(at);
    if (k >= 0) dir = s[k] ? [1, 0, 3, 2][dir] : [3, 2, 1, 0][dir];
  }
  return out;
}
export const lit = (p: Puzzle, s: number[]): Set<number> => new Set(p.lamps.flatMap((_, k) => beam(p, s, k)));
export const solved = (p: Puzzle, s: number[]): boolean => {
  const on = lit(p, s);
  return p.gems.every((g) => on.has(g));
};
export function make(level: Level, random: Random): Puzzle {
  const { size, mirrors: m, walls: w, lamps: l, gems: g, bends } = LEVELS[level];
  return until(() => {
    const cells = shuffle(Array.from({ length: size * size }, (_, i) => i), random);
    const lamps = cells.splice(0, l).map((at) => ({ at, dir: Math.floor(random() * 4) }));
    const mirrors = cells.splice(0, m);
    const walls = cells.splice(0, w);
    const solution = mirrors.map(() => (random() < 0.5 ? 1 : 0));
    const base = { size, mirrors, walls, lamps };
    const ways = lamps.map((_, k) => beam(base, solution, k));
    if (new Set(ways.flat().filter((i) => mirrors.includes(i))).size < bends || ways.some((way) => way.length < size)) return null;
    // Gems sit on the later part of the beams, behind several mirrors.
    const spots = new Set(ways.flatMap((way) => way.filter((i, k) => {
      const turns = way.slice(0, k).filter((c) => mirrors.includes(c)).length;
      return turns > 0 && !mirrors.includes(i) && !lamps.some((lamp) => lamp.at === i);
    })));
    if (spots.size < g) return null;
    const gems = shuffle([...spots], random).slice(0, g);
    const start = mirrors.map(() => (random() < 0.5 ? 1 : 0));
    const p = { ...base, gems, solution, start };
    const on = lit(p, start);
    return gems.filter((i) => on.has(i)).length <= g / 2 ? p : null;
  }, 30000);
}
