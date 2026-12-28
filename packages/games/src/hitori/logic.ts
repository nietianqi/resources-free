import { shuffle, type Random } from '@gp/game-sdk';
import { beside, isConnected, isUnique, linesOf, range, reach, solutions, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; dark: number }> = { easy: { size: 5, dark: 6 }, medium: { size: 6, dark: 9 }, hard: { size: 8, dark: 17 } };

/** 1 is a cell that is painted over. */
export function model(size: number, numbers: number[]): Model {
  const all = [...numbers.keys()];
  const checks: Check[] = [];
  for (const line of linesOf(size)) line.forEach((a, k) => line.slice(k + 1).forEach((b) => {
    if (numbers[a] === numbers[b]) checks.push({ cells: [a, b], ok: (v) => v[a] !== 0 || v[b] !== 0 });
  }));
  for (const i of all) for (const n of beside(i, size, size)) if (n > i) checks.push({ cells: [i, n], ok: (v) => v[i] !== 1 || v[n] !== 1 });
  checks.push({ cells: all, ok(v) {
    const start = all.find((i) => v[i] === 0);
    if (start === undefined) return true;
    const seen = reach(start, (i) => v[i] !== 1, size, size);
    return all.every((i) => v[i] !== 0 || seen.has(i));
  } });
  return { domains: all.map(() => 3), checks };
}
export function make(level: Level, random: Random): Puzzle {
  const { size, dark } = LEVELS[level];
  return until(() => {
    const solution = Array<number>(size * size).fill(0);
    let left = dark;
    for (const i of shuffle([...solution.keys()], random)) {
      if (!left) break;
      if (beside(i, size, size).some((n) => solution[n])) continue;
      solution[i] = 1;
      if (isConnected([...solution.keys()].filter((c) => !solution[c]), size, size)) left--;
      else solution[i] = 0;
    }
    if (left) return null;
    const numbers = [...solutions({ domains: solution.map(() => range(1, size)), different: linesOf(size) }, 1, random)![0]];
    // A painted cell repeats a number that stays in its row or column.
    for (const i of solution.keys()) if (solution[i]) {
      const line = shuffle([...solution.keys()].filter((c) => !solution[c] && (c % size === i % size || Math.floor(c / size) === Math.floor(i / size))), random);
      numbers[i] = numbers[line[0]];
    }
    if (!isUnique(model(size, numbers), 60)) return null;
    return { w: size, h: size, solution, given: solution.map(() => -1), clue: numbers.map(String) };
  });
}
