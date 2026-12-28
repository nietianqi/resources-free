import { shuffle, type Random } from '@gp/game-sdk';
import { beside, isUnique, thin, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; walls: number; clues: number }> = { easy: { size: 6, walls: 9, clues: 0.8 }, medium: { size: 8, walls: 17, clues: 0.6 }, hard: { size: 10, walls: 27, clues: 0.5 } };

/** Everything a lamp in a cell shines on, itself included. */
export function beam(i: number, size: number, wall: ArrayLike<unknown>): number[] {
  const out = [i];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let x = (i % size) + dx;
    let y = Math.floor(i / size) + dy;
    for (; x >= 0 && y >= 0 && x < size && y < size && !wall[y * size + x]; x += dx, y += dy) out.push(y * size + x);
  }
  return out;
}
export function model(size: number, wall: (string | null)[]): Model {
  const checks: Check[] = [];
  wall.forEach((text, i) => {
    if (text !== null) {
      const cells = beside(i, size, size).filter((n) => wall[n] === null);
      if (text.trim()) checks.push({ cells, ok(v) {
        let on = 0;
        let open = 0;
        for (const c of cells) if (v[c] === 1) on++;
        else if (v[c] < 0) open++;
        return on <= Number(text) && on + open >= Number(text);
      } });
      return;
    }
    const cells = beam(i, size, wall.map((w) => w !== null));
    checks.push({ cells, ok(v) {
      // Lit by something, and a lamp here is the only one in sight.
      let may = false;
      for (const c of cells) {
        if (v[c] === 1 && c !== i && v[i] === 1) return false;
        if (v[c]) may = true;
      }
      return may;
    } });
  });
  return { domains: wall.map((w) => (w === null ? 3 : 1)), checks };
}
export function make(level: Level, random: Random): Puzzle {
  const { size, walls, clues } = LEVELS[level];
  return until(() => {
    const black = Array<boolean>(size * size).fill(false);
    for (const i of shuffle([...black.keys()], random).slice(0, walls)) black[i] = true;
    const solution = Array<number>(size * size).fill(0);
    const lit = new Set<number>();
    for (const i of shuffle([...black.keys()], random)) if (!black[i] && !lit.has(i)) {
      solution[i] = 1;
      for (const c of beam(i, size, black)) lit.add(c);
    }
    const sum = (i: number) => String(beside(i, size, size).reduce((n, c) => n + solution[c], 0));
    const show = (kept: number[]) => black.map((b, i) => (b ? (kept.includes(i) ? sum(i) : ' ') : null));
    const all = black.flatMap((b, i) => (b ? [i] : []));
    if (!isUnique(model(size, show(all)), 60)) return null;
    const kept = thin(all, (rest) => isUnique(model(size, show(rest)), 60), random, Math.round(walls * clues));
    return { w: size, h: size, solution, given: solution.map(() => -1), wall: show(kept) };
  }, 20_000);
}
