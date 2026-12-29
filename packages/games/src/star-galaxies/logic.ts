import { shuffle, type Random } from '@gp/game-sdk';
import { beside, isConnected, until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** Centers are stored in half squares, so they can lie on lines and corners too. */
export interface Puzzle { size: number; centers: [number, number][]; /** Number of the galaxy each square belongs to. */ solution: number[] }
export const LEVELS: Record<Level, { size: number; largest: number }> = { easy: { size: 5, largest: 6 }, medium: { size: 7, largest: 9 }, hard: { size: 9, largest: 13 } };
/** The square on the other side of a center, or -1. */
export const opposite = (size: number, i: number, [cx, cy]: [number, number]): number => {
  const [x, y] = [cx - 1 - (i % size), cy - 1 - Math.floor(i / size)];
  return x < 0 || y < 0 || x >= size || y >= size ? -1 : y * size + x;
};
export function make(level: Level, random: Random): Puzzle {
  const { size, largest } = LEVELS[level];
  return until(() => {
    const solution = Array<number>(size * size).fill(-1);
    const centers: [number, number][] = [];
    for (const start of shuffle([...solution.keys()], random)) {
      if (solution[start] >= 0) continue;
      const [x, y] = [start % size, Math.floor(start / size)];
      // The center lies in the square, on one of its sides, or on a corner.
      const spots = shuffle<[number, number]>([[2 * x + 1, 2 * y + 1], [2 * x + 2, 2 * y + 1], [2 * x + 1, 2 * y + 2], [2 * x + 2, 2 * y + 2]], random);
      const center = spots.find((c) => {
        const cells = [0, 1].flatMap((a) => [0, 1].map((b) => [x + a, y + b])).filter(([a, b]) => Math.abs(2 * a + 1 - c[0]) <= 1 && Math.abs(2 * b + 1 - c[1]) <= 1);
        return cells.every(([a, b]) => a < size && b < size && solution[b * size + a] < 0);
      })!;
      const own: number[] = [];
      for (let b = y; b <= y + 1 && b < size; b++) for (let a = x; a <= x + 1 && a < size; a++) if (Math.abs(2 * a + 1 - center[0]) <= 1 && Math.abs(2 * b + 1 - center[1]) <= 1) own.push(b * size + a);
      own.forEach((i) => (solution[i] = centers.length));
      const target = 2 + Math.floor(random() * largest);
      for (let tries = 0; tries < 60 && own.length < target; tries++) {
        const edge = own.flatMap((i) => beside(i, size, size)).filter((i) => solution[i] < 0);
        if (!edge.length) break;
        const a = edge[Math.floor(random() * edge.length)];
        const b = opposite(size, a, center);
        if (b < 0 || solution[b] >= 0) continue;
        for (const i of new Set([a, b])) {
          solution[i] = centers.length;
          own.push(i);
        }
      }
      centers.push(center);
    }
    const single = centers.filter((_, c) => solution.filter((v) => v === c).length === 1).length;
    return single <= size * 0.8 ? { size, centers, solution } : null;
  });
}
/** Pieces of the board between the walls. The walls are the lines between two squares: lying neighbours first, then standing ones. */
export const wall = (size: number, a: number, b: number): number => (Math.abs(a - b) === 1 ? Math.min(a, b) : size * size + Math.min(a, b));
export function areas(p: Puzzle, s: number[]): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let i = 0; i < p.size ** 2; i++) {
    if (seen.has(i)) continue;
    const area = [i];
    seen.add(i);
    for (const at of area) for (const n of beside(at, p.size, p.size)) if (!seen.has(n) && s[wall(p.size, at, n)] !== 1) {
      seen.add(n);
      area.push(n);
    }
    out.push(area);
  }
  return out;
}
/** The number of the galaxy when an area looks the same after half a turn around its only center, else -1. */
export function galaxy(p: Puzzle, area: number[]): number {
  const inside = new Set(area);
  const at = (c: [number, number]) => [Math.floor((c[0] - 1) / 2), Math.ceil((c[0] - 1) / 2)].flatMap((x) => [Math.floor((c[1] - 1) / 2), Math.ceil((c[1] - 1) / 2)].map((y) => y * p.size + x));
  const own = p.centers.flatMap((c, i) => (at(c).some((cell) => inside.has(cell)) ? [i] : []));
  if (own.length !== 1) return -1;
  return area.every((i) => inside.has(opposite(p.size, i, p.centers[own[0]]))) && isConnected(area, p.size, p.size) ? own[0] : -1;
}
export const solved = (p: Puzzle, s: number[]): boolean => areas(p, s).every((area) => galaxy(p, area) >= 0);
export const right = (p: Puzzle, a: number, b: number): number => (p.solution[a] === p.solution[b] ? 0 : 1);
