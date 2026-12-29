import { shuffle, type Random } from '@gp/game-sdk';
import { until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** Points on a grid that is `w` wide, and the lines between them. */
export interface Puzzle { w: number; h: number; lines: [number, number][] }
export const LEVELS: Record<Level, { w: number; h: number; lines: number }> = { easy: { w: 3, h: 3, lines: 10 }, medium: { w: 4, h: 4, lines: 19 }, hard: { w: 5, h: 5, lines: 32 } };
export const lineOf = (p: Puzzle, a: number, b: number): number => p.lines.findIndex((l) => l.includes(a) && l.includes(b) && a !== b);
export function make(level: Level, random: Random): Puzzle {
  const { w, h, lines: wanted } = LEVELS[level];
  return until(() => {
    let at = Math.floor(random() * w * h);
    const lines: [number, number][] = [];
    const used = new Set<string>();
    const key = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
    while (lines.length < wanted) {
      const [x, y] = [at % w, Math.floor(at / w)];
      const ways: number[] = [];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const [a, b] = [x + dx, y + dy];
        if (a < 0 || b < 0 || a >= w || b >= h) continue;
        const to = b * w + a;
        // Two slanted lines through the same square would cross without a point.
        if (used.has(key(at, to)) || (dx && dy && used.has(key(y * w + a, b * w + x)))) continue;
        ways.push(to);
      }
      if (!ways.length) return null;
      const to = shuffle(ways, random)[0];
      used.add(key(at, to));
      lines.push([at, to]);
      at = to;
    }
    return { w, h, lines: shuffle(lines, random) };
  });
}
/** Lines used by a way. */
export const drawn = (p: Puzzle, s: number[]): Set<number> => new Set(s.slice(1).map((to, i) => lineOf(p, s[i], to)));
export const solved = (p: Puzzle, s: number[]): boolean => s.length === p.lines.length + 1;
/** The rest of a way that draws all other lines, or null. */
export function finish(p: Puzzle, s: number[]): number[] | null {
  const done = drawn(p, s);
  const left = p.lines.filter((_, i) => !done.has(i));
  const odd = (start: number) => {
    const degree = new Map<number, number>();
    left.flat().forEach((i) => degree.set(i, (degree.get(i) ?? 0) + 1));
    const list = [...degree].filter(([, n]) => n % 2).map(([i]) => i);
    return list.length === 0 ? degree.has(start) || !left.length : list.length === 2 && list.includes(start);
  };
  const walk = (start: number): number[] | null => {
    if (!odd(start)) return null;
    const open = [...left];
    const stack = [start];
    const way: number[] = [];
    while (stack.length) {
      const at = stack.at(-1)!;
      const k = open.findIndex((l) => l.includes(at));
      if (k < 0) way.push(stack.pop()!);
      else {
        const [[a, b]] = open.splice(k, 1);
        stack.push(a === at ? b : a);
      }
    }
    return open.length || way.length !== left.length + 1 ? null : way.reverse();
  };
  if (s.length) return walk(s.at(-1)!)?.slice(1) ?? null;
  for (const start of new Set(left.flat())) {
    const way = walk(start);
    if (way) return way;
  }
  return null;
}
/** Goes to a point if a free line leads there. One step back is always possible. */
export function step(p: Puzzle, s: number[], to: number): number[] | null {
  if (!s.length) return p.lines.some((l) => l.includes(to)) ? [to] : null;
  if (s.length > 1 && s.at(-2) === to) return s.slice(0, -1);
  if (s.length === 1 && s[0] !== to && lineOf(p, s[0], to) < 0) return p.lines.some((l) => l.includes(to)) ? [to] : null;
  const line = lineOf(p, s.at(-1)!, to);
  return line < 0 || drawn(p, s).has(line) ? null : [...s, to];
}
