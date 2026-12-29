import { shuffle, type Random } from '@gp/game-sdk';
import { cellsOfRegions, cutUp, until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** Shapes are lists of squares. The state is x, y for each shape in quarter squares of the board. Shapes in the tray lie below it. */
export interface Puzzle { w: number; h: number; tray: number; shapes: [number, number][][]; home: number[]; start: number[] }
export const LEVELS: Record<Level, { w: number; h: number; smallest: number; largest: number; count: [number, number] }> = {
  easy: { w: 5, h: 5, smallest: 3, largest: 5, count: [5, 7] }, medium: { w: 6, h: 6, smallest: 4, largest: 6, count: [7, 8] }, hard: { w: 8, h: 7, smallest: 4, largest: 6, count: [10, 12] },
};
export function make(level: Level, random: Random): Puzzle {
  const { w, h, smallest, largest, count } = LEVELS[level];
  return until(() => {
    const groups = cellsOfRegions(cutUp(w, h, largest, random, smallest));
    if (groups.length < count[0] || groups.length > count[1] || groups.some((g) => g.length < 3)) return null;
    const home: number[] = [];
    const shapes = groups.map((cells) => {
      const [x, y] = [Math.min(...cells.map((i) => i % w)), Math.min(...cells.map((i) => Math.floor(i / w)))];
      home.push(x, y);
      return cells.map((i): [number, number] => [(i % w) - x, Math.floor(i / w) - y]);
    });
    // The tray is filled in rows. Shapes lie there at half size.
    const start: number[] = [];
    let [x, y, row] = [0, h + 0.6, 0];
    for (const k of shuffle([...shapes.keys()], random)) {
      const [sw, sh] = [0, 1].map((d) => Math.max(...shapes[k].map((c) => c[d])) + 1);
      if (x + sw / 2 > w) [x, y, row] = [0, y + row + 0.25, 0];
      [start[2 * k], start[2 * k + 1]] = [x, y];
      x += sw / 2 + 0.3;
      row = Math.max(row, sh / 2);
    }
    return { w, h, tray: y + row + 0.2, shapes, home, start };
  });
}
export const inTray = (p: Puzzle, s: number[], k: number): boolean => s[2 * k] === p.start[2 * k] && s[2 * k + 1] === p.start[2 * k + 1];
/** Squares of a shape on the board. */
export const squares = (p: Puzzle, s: number[], k: number): number[] => p.shapes[k].map(([a, b]) => (s[2 * k + 1] + b) * p.w + s[2 * k] + a);
export function fits(p: Puzzle, s: number[], k: number, x: number, y: number): boolean {
  if (p.shapes[k].some(([a, b]) => x + a < 0 || y + b < 0 || x + a >= p.w || y + b >= p.h)) return false;
  const mine = new Set(p.shapes[k].map(([a, b]) => (y + b) * p.w + x + a));
  return p.shapes.every((_, j) => j === k || inTray(p, s, j) || !squares(p, s, j).some((i) => mine.has(i)));
}
export const put = (s: number[], k: number, x: number, y: number): number[] => s.map((v, i) => (i === 2 * k ? x : i === 2 * k + 1 ? y : v));
export const solved = (p: Puzzle, s: number[]): boolean => p.shapes.every((_, k) => !inTray(p, s, k) && fits(p, s, k, s[2 * k], s[2 * k + 1]));
/** Puts one shape in its place of the solution. Shapes in the way go back to the tray. */
export function help(p: Puzzle, s: number[], random: Random): number[] | null {
  const open = [...p.shapes.keys()].filter((k) => s[2 * k] !== p.home[2 * k] || s[2 * k + 1] !== p.home[2 * k + 1]);
  if (!open.length) return null;
  const k = open[Math.floor(random() * open.length)];
  let out = put(s, k, p.home[2 * k], p.home[2 * k + 1]);
  const mine = new Set(squares(p, out, k));
  for (const j of p.shapes.keys()) if (j !== k && !inTray(p, out, j) && squares(p, out, j).some((i) => mine.has(i))) out = put(out, j, p.start[2 * j], p.start[2 * j + 1]);
  return out;
}
