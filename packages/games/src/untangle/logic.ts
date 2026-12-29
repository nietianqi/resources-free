import { shuffle, type Random } from '@gp/game-sdk';
import { until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** Points live on a board of 100 x 100. The state is x, y, x, y and so on. */
export interface Puzzle { lines: [number, number][]; start: number[]; home: number[] }
export const LEVELS: Record<Level, { points: number; lines: number }> = { easy: { points: 8, lines: 12 }, medium: { points: 14, lines: 23 }, hard: { points: 22, lines: 38 } };
type P = [number, number];
export const point = (s: number[], i: number): P => [s[2 * i], s[2 * i + 1]];
const side = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Whether two lines cross. Lines that share a point do not count unless one lies on the other. */
export function cross(s: number[], [a, b]: [number, number], [c, d]: [number, number]): boolean {
  const [p, q, r, t] = [a, b, c, d].map((i) => point(s, i));
  const shared = a === c || a === d ? a : b === c || b === d ? b : -1;
  if (shared >= 0) {
    const [o, u, v] = [shared, a === shared ? b : a, c === shared ? d : c].map((i) => point(s, i));
    return Math.abs(side(o, u, v)) < 1e-6 && (u[0] - o[0]) * (v[0] - o[0]) + (u[1] - o[1]) * (v[1] - o[1]) > 0;
  }
  return side(p, q, r) * side(p, q, t) <= 0 && side(r, t, p) * side(r, t, q) <= 0;
}
export const tangled = (lines: [number, number][], s: number[]): Set<number> => {
  const out = new Set<number>();
  lines.forEach((l, i) => lines.slice(i + 1).forEach((m, k) => {
    if (cross(s, l, m)) {
      out.add(i);
      out.add(i + 1 + k);
    }
  }));
  return out;
};
export function make(level: Level, random: Random): Puzzle {
  const { points, lines: wanted } = LEVELS[level];
  return until(() => {
    const home: number[] = [];
    for (let tries = 0; tries < 2000 && home.length < points * 2; tries++) {
      const [x, y] = [8 + random() * 84, 8 + random() * 84];
      let near = false;
      for (let i = 0; i < home.length; i += 2) if (Math.hypot(home[i] - x, home[i + 1] - y) < 76 / Math.sqrt(points)) near = true;
      if (!near) home.push(Math.round(x), Math.round(y));
    }
    if (home.length < points * 2) return null;
    const all: { l: [number, number]; d: number }[] = [];
    for (let a = 0; a < points; a++) for (let b = a + 1; b < points; b++) all.push({ l: [a, b], d: Math.hypot(home[2 * a] - home[2 * b], home[2 * a + 1] - home[2 * b + 1]) * (0.8 + random() * 0.4) });
    const lines: [number, number][] = [];
    const degree = Array<number>(points).fill(0);
    for (const { l } of all.sort((p, q) => p.d - q.d)) {
      if (lines.length === wanted) break;
      if (degree[l[0]] > 5 || degree[l[1]] > 5 || lines.some((m) => cross(home, l, m))) continue;
      lines.push(l);
      l.forEach((i) => degree[i]++);
    }
    if (lines.length < wanted || degree.some((d) => d < 2)) return null;
    const order = shuffle([...degree.keys()], random);
    const start: number[] = [];
    order.forEach((i, k) => {
      start[2 * i] = Math.round((50 + 42 * Math.cos((2 * Math.PI * k) / points)) * 10) / 10;
      start[2 * i + 1] = Math.round((50 + 42 * Math.sin((2 * Math.PI * k) / points)) * 10) / 10;
    });
    return tangled(lines, start).size > lines.length * 0.6 ? { lines, start, home } : null;
  });
}
export const solved = (p: Puzzle, s: number[]): boolean => !tangled(p.lines, s).size;
