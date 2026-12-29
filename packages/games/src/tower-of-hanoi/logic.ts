import type { Level } from '../sketch/sketch.ts';

/** The state holds the peg of each disk, smallest first, and at the end the chosen peg or -1. */
export interface Puzzle { disks: number }
export const LEVELS: Record<Level, number> = { easy: 4, medium: 5, hard: 7 };
export const make = (level: Level): Puzzle => ({ disks: LEVELS[level] });
export const top = (p: Puzzle, s: number[], peg: number): number => s.slice(0, p.disks).indexOf(peg);
export function move(p: Puzzle, s: number[], from: number, to: number): number[] | null {
  const [disk, under] = [top(p, s, from), top(p, s, to)];
  if (from === to || disk < 0 || (under >= 0 && under < disk)) return null;
  return s.map((v, i) => (i === disk ? to : i === p.disks ? -1 : v));
}
export const solved = (p: Puzzle, s: number[]): boolean => s.slice(0, p.disks).every((peg) => peg === 2);
/** The next move of the shortest way to bring everything to the last peg. */
export function best(p: Puzzle, s: number[]): [number, number] | null {
  let goal = 2;
  let out: [number, number] | null = null;
  for (let disk = p.disks - 1; disk >= 0; disk--) if (s[disk] !== goal) {
    out = [s[disk], goal];
    goal = 3 - s[disk] - goal;
  }
  return out;
}
