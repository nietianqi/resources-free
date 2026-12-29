import type { Random } from '@gp/game-sdk';
import { beside } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

export interface Puzzle { size: number; /** Ways of the solution, one for each colour. */ ways: number[][] }
export const LEVELS: Record<Level, { size: number; colors: number }> = { easy: { size: 5, colors: 5 }, medium: { size: 7, colors: 7 }, hard: { size: 9, colors: 10 } };

/** One line through all squares. It starts as a snake and is then rearranged at its ends many times. */
export function wander(size: number, random: Random): number[] {
  let way = Array.from({ length: size * size }, (_, i) => {
    const y = Math.floor(i / size);
    return y * size + (y % 2 ? size - 1 - (i % size) : i % size);
  });
  for (let n = 0; n < size * size * 12; n++) {
    if (random() < 0.5) way.reverse();
    const near = beside(way[0], size, size).filter((i) => i !== way[1]);
    const k = way.indexOf(near[Math.floor(random() * near.length)]);
    if (k > 0) way = [...way.slice(0, k).reverse(), ...way.slice(k)];
  }
  return way;
}
/** How often a way runs next to itself. Such ways look odd, because a shortcut would do. */
const folds = (way: number[], size: number): number => way.reduce((sum, a, i) => sum + way.slice(i + 2).filter((b) => beside(a, size, size).includes(b)).length, 0);
export function make(level: Level, random: Random): Puzzle {
  const { size, colors } = LEVELS[level];
  let best: number[][] = [];
  let least = Infinity;
  for (let n = 0; n < 60; n++) {
    const line = wander(size, random);
    for (let k = 0; k < 12; k++) {
      const cuts = new Set([0]);
      for (let tries = 0; tries < 200 && cuts.size < colors; tries++) {
        const c = 3 + Math.floor(random() * (line.length - 5));
        if ([...cuts].every((d) => Math.abs(c - d) >= 3)) cuts.add(c);
      }
      if (cuts.size < colors) continue;
      const at = [...cuts].sort((a, b) => a - b);
      const ways = at.map((from, i) => line.slice(from, at[i + 1] ?? line.length));
      const bad = ways.reduce((sum, way) => sum + folds(way, size) + (beside(way[0], size, size).includes(way.at(-1)!) ? 9 : 0), 0);
      if (bad < least) [best, least] = [ways, bad];
    }
  }
  return { size, ways: best };
}
/** The state holds all ways one after another, each with its length in front. */
export const unpack = (p: Puzzle, s: number[]): number[][] => {
  const out: number[][] = [];
  for (let at = 0; out.length < p.ways.length; at += s[at] + 1) out.push(s.slice(at + 1, at + 1 + s[at]));
  return out;
};
export const pack = (ways: number[][]): number[] => ways.flatMap((way) => [way.length, ...way]);
export const complete = (p: Puzzle, way: number[], color: number): boolean => {
  const [a, b] = [p.ways[color][0], p.ways[color].at(-1)!];
  return way.length > 1 && ((way[0] === a && way.at(-1) === b) || (way[0] === b && way.at(-1) === a));
};
export const solved = (p: Puzzle, s: number[]): boolean => {
  const ways = unpack(p, s);
  return ways.every((way, c) => complete(p, way, c)) && new Set(ways.flat()).size === p.size ** 2;
};
/** Leads the way of a colour one square further. Other ways are cut where it crosses them. */
export function extend(p: Puzzle, ways: number[][], color: number, to: number): number[][] | null {
  const way = ways[color];
  const back = way.indexOf(to);
  if (back >= 0) return back === way.length - 1 ? null : ways.map((w, c) => (c === color ? way.slice(0, back + 1) : w));
  if (!way.length || complete(p, way, color) || !beside(way.at(-1)!, p.size, p.size).includes(to)) return null;
  if (p.ways.some((w, c) => c !== color && (w[0] === to || w.at(-1) === to))) return null;
  return ways.map((w, c) => (c === color ? [...way, to] : w.includes(to) ? w.slice(0, w.indexOf(to)) : w));
}
