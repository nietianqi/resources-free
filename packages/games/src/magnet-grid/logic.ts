import type { Random } from '@gp/game-sdk';
import { beside, columnsOf, isUnique, rowsOf, thin, until, type Check, type Model } from '../puzzle/solver.ts';
import { cover } from '../domino-hunt/logic.ts';
import type { Level } from '../sketch/sketch.ts';

/** One value for each domino: 0 blank, 1 plus on the first square, 2 minus on the first square. */
export interface Puzzle { w: number; h: number; pieces: [number, number][]; plus: (number | null)[]; minus: (number | null)[]; solution: number[] }
export const LEVELS: Record<Level, { w: number; h: number; clues: number }> = { easy: { w: 4, h: 5, clues: 15 }, medium: { w: 6, h: 6, clues: 19 }, hard: { w: 8, h: 7, clues: 24 } };
export const lines = (w: number, h: number): number[][] => [...rowsOf(w, h), ...columnsOf(w, h)];
/** 1 plus, -1 minus, 0 blank, null still open. */
export const pole = (pieces: [number, number][], owner: number[], s: ArrayLike<number>, i: number): number | null => {
  const v = s[owner[i]];
  return v < 0 ? null : v === 0 ? 0 : (pieces[owner[i]][0] === i) === (v === 1) ? 1 : -1;
};
export const owners = (pieces: [number, number][]): number[] => {
  const out: number[] = [];
  pieces.forEach((cells, k) => cells.forEach((i) => (out[i] = k)));
  return out;
};
export function model({ w, h, pieces, plus, minus }: Omit<Puzzle, 'solution'>): Model {
  const owner = owners(pieces);
  const checks: Check[] = [];
  for (let i = 0; i < w * h; i++) for (const n of beside(i, w, h)) if (n > i && owner[n] !== owner[i]) checks.push({
    cells: [owner[i], owner[n]],
    ok(s) {
      const [a, b] = [pole(pieces, owner, s, i), pole(pieces, owner, s, n)];
      return a === null || b === null || a === 0 || a !== b;
    },
  });
  lines(w, h).forEach((line, k) => [[plus[k], 1], [minus[k], -1]].forEach(([want, kind]) => {
    if (want === null) return;
    checks.push({
      cells: [...new Set(line.map((i) => owner[i]))],
      ok(s) {
        let [on, open] = [0, 0];
        for (const i of line) {
          const v = pole(pieces, owner, s, i);
          if (v === kind) on++;
          else if (v === null) open++;
        }
        return on <= want! && on + open >= want!;
      },
    });
  }));
  return { domains: pieces.map(() => 7), checks };
}
export function make(level: Level, random: Random): Puzzle {
  const { w, h, clues } = LEVELS[level];
  return until(() => {
    const pieces = cover(w, h, random).flatMap((other, i): [number, number][] => (other > i ? [[i, other]] : []));
    const owner = owners(pieces);
    const solution: number[] = pieces.map(() => -1);
    const fits = (k: number, v: number) => {
      const s = solution.map((old, i) => (i === k ? v : old));
      return pieces[k].every((i) => beside(i, w, h).every((n) => owner[n] === k || pole(pieces, owner, s, n) === null || pole(pieces, owner, s, i) !== pole(pieces, owner, s, n)));
    };
    pieces.forEach((_, k) => {
      const options = [1, 2].filter((v) => fits(k, v));
      solution[k] = !options.length || random() < 0.16 ? 0 : options[Math.floor(random() * options.length)];
    });
    const sums = (kind: number) => lines(w, h).map((line) => line.filter((i) => pole(pieces, owner, solution, i) === kind).length);
    const all = [...sums(1), ...sums(-1)];
    const build = (kept: number[]) => {
      const set = new Set(kept);
      const shown = all.map((n, i) => (set.has(i) ? n : null));
      return { w, h, pieces, plus: shown.slice(0, w + h), minus: shown.slice(w + h) };
    };
    const works = (kept: number[]) => isUnique(model(build(kept)), 300);
    if (!works([...all.keys()])) return null;
    return { ...build(thin([...all.keys()], works, random, clues)), solution };
  });
}
export function solved(p: Puzzle, s: number[]): boolean {
  return s.every((v) => v >= 0) && model(p).checks!.every((check) => check.ok(s));
}
