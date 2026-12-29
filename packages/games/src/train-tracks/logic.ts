import type { Random } from '@gp/game-sdk';
import { beside, until } from '../puzzle/solver.ts';
import { between, net, type Net } from '../sketch/edges.ts';
import type { Level } from '../sketch/sketch.ts';

/** The track runs from the left side at row `from` to the bottom side at column `to`. */
export interface Puzzle { size: number; from: number; to: number; rows: number[]; columns: number[]; solution: number[]; /** Lines that are there from the start. */ given: number[] }
export const LEVELS: Record<Level, { size: number; shown: number }> = { easy: { size: 6, shown: 5 }, medium: { size: 8, shown: 6 }, hard: { size: 10, shown: 7 } };
export const grid = (size: number): Net => net(size, size);

function walk(size: number, start: number, end: number, random: Random): number[] | null {
  const way = [start];
  const used = new Set(way);
  let steps = 0;
  const go = (): boolean => {
    const at = way.at(-1)!;
    if (at === end && way.length >= size * size * 0.42) return true;
    if (at === end || ++steps > 1500) return false;
    // A square that is already next to two parts of the way would make tight corners, so those come last.
    const next = beside(at, size, size).filter((i) => !used.has(i)).map((i) => ({ i, k: random() + beside(i, size, size).filter((n) => used.has(n)).length * 0.45 })).sort((a, b) => a.k - b.k);
    for (const { i } of next) {
      way.push(i);
      used.add(i);
      if (go()) return true;
      used.delete(way.pop()!);
      if (steps > 1500) return false;
    }
    return false;
  };
  return go() ? way : null;
}
export function make(level: Level, random: Random): Puzzle {
  const { size, shown } = LEVELS[level];
  const g = grid(size);
  return until(() => {
    const from = Math.floor(random() * (size - 2));
    const to = 1 + Math.floor(random() * (size - 1));
    const way = walk(size, from * size, (size - 1) * size + to, random);
    if (!way) return null;
    const solution = g.ends.map(() => 0);
    way.slice(1).forEach((i, k) => (solution[between(g, way[k], i)] = 1));
    const line = Array.from({ length: size }, (_, i) => i);
    const parts = way.slice(1).map((i, k) => between(g, way[k], i));
    const step = parts.length / shown;
    const given = Array.from({ length: shown }, (_, k) => parts[Math.floor((k + random() * 0.9) * step)]);
    return { size, from, to, solution, given, rows: line.map((y) => way.filter((i) => Math.floor(i / size) === y).length), columns: line.map((x) => way.filter((i) => i % size === x).length) };
  });
}
/** Squares with track in them. */
export const used = (p: Puzzle, s: number[]): Set<number> => {
  const g = grid(p.size);
  return new Set([p.from * p.size, (p.size - 1) * p.size + p.to, ...s.flatMap((v, e) => (v === 1 ? g.ends[e] : []))]);
};
export const lineCounts = (p: Puzzle, s: number[]): { rows: number[]; columns: number[] } => {
  const cells = [...used(p, s)];
  const line = Array.from({ length: p.size }, (_, i) => i);
  return { rows: line.map((y) => cells.filter((i) => Math.floor(i / p.size) === y).length), columns: line.map((x) => cells.filter((i) => i % p.size === x).length) };
};
export function solved(p: Puzzle, s: number[]): boolean {
  const g = grid(p.size);
  const end = (p.size - 1) * p.size + p.to;
  let [at, last] = [p.from * p.size, -1];
  const seen = new Set([at]);
  while (at !== end) {
    const next = g.of[at].filter((e) => s[e] === 1 && e !== last);
    if (next.length !== 1) return false;
    last = next[0];
    at = g.ends[last][0] === at ? g.ends[last][1] : g.ends[last][0];
    if (seen.has(at)) return false;
    seen.add(at);
  }
  if (g.of[end].filter((e) => s[e] === 1).length !== (seen.size > 1 ? 1 : 0) || seen.size !== used(p, s).size) return false;
  const { rows, columns } = lineCounts(p, s);
  return rows.every((n, i) => n === p.rows[i]) && columns.every((n, i) => n === p.columns[i]);
}
