import { shortest } from '../sketch/search.ts';
import type { Level } from '../sketch/sketch.ts';

/** 1 is a frog that goes right, 2 one that goes left, 0 the free stone. */
export interface Puzzle { each: number }
export const LEVELS: Record<Level, number> = { easy: 3, medium: 4, hard: 6 };
export const make = (level: Level): Puzzle => ({ each: LEVELS[level] });
export const begin = (p: Puzzle): number[] => [...Array(p.each).fill(1), 0, ...Array(p.each).fill(2)];
/** A frog steps onto the free stone in front of it, or jumps over one frog of the other colour. */
export function hop(s: number[], i: number): number[] | null {
  const dir = s[i] === 1 ? 1 : s[i] === 2 ? -1 : 0;
  if (!dir) return null;
  const to = s[i + dir] === 0 ? i + dir : s[i + 2 * dir] === 0 && s[i + dir] !== s[i] ? i + 2 * dir : -1;
  return to < 0 ? null : s.map((v, k) => (k === i ? 0 : k === to ? s[i] : v));
}
export const solved = (p: Puzzle, s: number[]): boolean => s.every((v, i) => v === (i < p.each ? 2 : i === p.each ? 0 : 1));
export const solve = (p: Puzzle, s: number[]): number[][] | null => shortest(s, String, (v) => v.flatMap((_, i) => {
  const to = hop(v, i);
  return to ? [to] : [];
}), (v) => solved(p, v));
