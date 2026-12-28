import type { Random } from '@gp/game-sdk';
import { cellsOfRegions, cutUp, giveCells, linesOf, range, solutions, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; cage: number; signs: string }> = { easy: { size: 4, cage: 2, signs: '+-' }, medium: { size: 5, cage: 3, signs: '+-×÷' }, hard: { size: 6, cage: 4, signs: '+-×÷' } };

export function result(sign: string, numbers: number[]): number {
  if (sign === '+') return numbers.reduce((a, b) => a + b, 0);
  if (sign === '×') return numbers.reduce((a, b) => a * b, 1);
  const [high, low] = [Math.max(...numbers), Math.min(...numbers)];
  return sign === '-' ? high - low : high / low;
}
export const cageCheck = (cells: number[], sign: string, goal: number, size: number): Check => ({
  cells,
  ok(values) {
    const known: number[] = [];
    for (const cell of cells) if (values[cell] >= 0) known.push(values[cell]);
    const open = cells.length - known.length;
    if (!open) return result(sign || '+', known) === goal;
    if (sign === '+') {
      const sum = result('+', known);
      return sum + open <= goal && sum + open * size >= goal;
    }
    if (sign === '×') {
      const product = result('×', known);
      return goal % product === 0 && product * size ** open >= goal;
    }
    if (!known.length) return true;
    for (let v = 1; v <= size; v++) if (result(sign, [known[0], v]) === goal) return true;
    return false;
  },
});
export const model = (size: number, region: number[], label: (string | null)[]): Model => ({
  domains: Array(size * size).fill(range(1, size)),
  different: linesOf(size),
  checks: cellsOfRegions(region).map((cells) => {
    const [, goal, sign] = /^(\d+)(.?)$/.exec(label[cells[0]]!)!;
    return cageCheck(cells, sign, Number(goal), size);
  }),
});
export function make(level: Level, random: Random): Puzzle {
  const { size, cage, signs } = LEVELS[level];
  const [solution] = solutions({ domains: Array(size * size).fill(range(1, size)), different: linesOf(size) }, 1, random)!;
  const region = cutUp(size, size, cage, random);
  const corner = Array<string | null>(size * size).fill(null);
  for (const cells of cellsOfRegions(region)) {
    const numbers = cells.map((i) => solution[i]);
    const fits = [...signs].filter((s) => (s === '+' || s === '×' || cells.length === 2) && Number.isInteger(result(s, numbers)));
    // Division fits less often than the others, so it goes first when it can.
    const sign = cells.length === 1 ? '' : fits.includes('÷') && random() < 0.7 ? '÷' : fits[Math.floor(random() * fits.length)];
    corner[cells[0]] = result(sign || '+', numbers) + sign;
  }
  const given = giveCells(model(size, region, corner), solution, random);
  // A cage of one cell is as good as filled in.
  for (const cells of cellsOfRegions(region)) if (cells.length === 1) {
    given[cells[0]] = solution[cells[0]];
    corner[cells[0]] = String(solution[cells[0]]);
  }
  return { w: size, h: size, solution, given, region, corner };
}
