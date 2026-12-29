import { shuffle, type Random } from '@gp/game-sdk';
import { beside, until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** `w` x `h` numbers from 0 to `top`. The solution holds the partner of each square. */
export interface Puzzle { w: number; h: number; top: number; cells: number[]; solution: number[] }
export const LEVELS: Record<Level, number> = { easy: 4, medium: 5, hard: 6 };
export const pairKey = (a: number, b: number): number => (a < b ? a * 10 + b : b * 10 + a);

/** Covers the board with random dominoes. */
export function cover(w: number, h: number, random: Random): number[] {
  return until(() => {
    const partner = Array<number>(w * h).fill(-1);
    for (;;) {
      let pick = -1;
      let least = 9;
      for (const i of shuffle([...partner.keys()], random)) {
        if (partner[i] >= 0) continue;
        const free = beside(i, w, h).filter((n) => partner[n] < 0).length;
        if (!free) return null;
        if (free < least) [pick, least] = [i, free];
      }
      if (pick < 0) return partner;
      const near = beside(pick, w, h).filter((n) => partner[n] < 0);
      const other = near[Math.floor(random() * near.length)];
      partner[pick] = other;
      partner[other] = pick;
    }
  });
}
/** Counts the ways to cut the numbers into a full set of dominoes. */
export function count(p: Pick<Puzzle, 'w' | 'h' | 'cells'>, limit = 2, budget = 1500): number {
  let found = 0;
  let steps = 0;
  const near = p.cells.map((_, i) => beside(i, p.w, p.h));
  const go = (used: Set<number>, taken: Uint8Array): void => {
    if (++steps > budget) found = limit;
    if (found >= limit) return;
    let best: [number, number][] | null = null;
    const byPair = new Map<number, [number, number][]>();
    for (let i = 0; i < taken.length; i++) {
      if (taken[i]) continue;
      const fits: [number, number][] = [];
      for (const n of near[i]) {
        const key = pairKey(p.cells[i], p.cells[n]);
        if (taken[n] || used.has(key)) continue;
        fits.push([i, n]);
        if (i < n) byPair.set(key, [...(byPair.get(key) ?? []), [i, n]]);
      }
      if (!fits.length) return;
      if (!best || fits.length < best.length) best = fits;
    }
    if (!best) {
      found++;
      return;
    }
    // Each domino that is still missing needs a place too.
    if (byPair.size < taken.reduce((sum, t) => sum + (t ? 0 : 1), 0) / 2) return;
    for (const places of byPair.values()) if (places.length < best.length) best = places;
    for (const [a, b] of best) {
      const next = taken.slice();
      next[a] = next[b] = 1;
      go(new Set(used).add(pairKey(p.cells[a], p.cells[b])), next);
    }
  };
  go(new Set(), new Uint8Array(p.cells.length));
  return found;
}
export function make(level: Level, random: Random): Puzzle {
  const top = LEVELS[level];
  const [w, h] = [top + 1, top + 2];
  return until(() => {
    const solution = cover(w, h, random);
    const set: [number, number][] = [];
    for (let a = 0; a <= top; a++) for (let b = a; b <= top; b++) set.push([a, b]);
    const cells = Array<number>(w * h).fill(0);
    const order = shuffle(set, random);
    let k = 0;
    solution.forEach((other, i) => {
      if (other < i) return;
      const [a, b] = random() < 0.5 ? order[k] : [order[k][1], order[k][0]];
      cells[i] = a;
      cells[other] = b;
      k++;
    });
    return count({ w, h, cells }) === 1 ? { w, h, top, cells, solution } : null;
  }, 20000);
}
export const solved = (p: Puzzle, s: number[]): boolean => s.every((v) => v >= 0) && new Set(s.map((v, i) => pairKey(p.cells[i], p.cells[v]))).size === s.length / 2;
/** Joins two squares, or parts them again. Old partners become free. */
export function link(s: number[], a: number, b: number): number[] {
  const out = [...s];
  const apart = s[a] === b;
  for (const i of [a, b]) if (out[i] >= 0) {
    out[out[i]] = -1;
    out[i] = -1;
  }
  if (!apart) [out[a], out[b]] = [b, a];
  return out;
}
