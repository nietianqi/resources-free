import { shuffle, type Random } from '@gp/game-sdk';
import { around, beside, cellsOfRegions, countCheck, isConnected, linesOf, solutions, turned, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';
import { BANK } from './bank.ts';

export const LEVELS: Record<Level, { size: number; stars: number }> = { easy: { size: 6, stars: 1 }, medium: { size: 8, stars: 1 }, hard: { size: 9, stars: 2 } };

export const model = (size: number, stars: number, region: number[]): Model => ({
  domains: Array(size * size).fill(3),
  checks: [
    ...[...linesOf(size), ...cellsOfRegions(region)].map((cells) => countCheck(cells, stars)),
    ...Array.from({ length: size * size }, (_, i) => i).flatMap((i) => around(i, size, size).filter((n) => n > i).map((n): Check => ({ cells: [i, n], ok: (v) => v[i] !== 1 || v[n] !== 1 }))),
  ],
});
/** Grows one area around each group of stars until the board is full. */
function areas(size: number, stars: number, solution: number[], random: Random): number[] | null {
  const region = Array<number>(size * size).fill(-1);
  let left = shuffle(solution.flatMap((v, i) => (v ? [i] : [])), random);
  for (let r = 0; r < size; r++) {
    const first = left.shift()!;
    region[first] = r;
    if (stars === 1) continue;
    const gap = (i: number) => Math.abs((i % size) - (first % size)) + Math.abs(Math.floor(i / size) - Math.floor(first / size));
    const second = [...left].sort((a, b) => gap(a) - gap(b))[0];
    left = left.filter((i) => i !== second);
    // Walk to the second star, first along one side and then along the other.
    let [x, y] = [first % size, Math.floor(first / size)];
    const [tx, ty] = [second % size, Math.floor(second / size)];
    while (x !== tx || y !== ty) {
      if (x !== tx && (y === ty || random() < 0.5)) x += Math.sign(tx - x);
      else y += Math.sign(ty - y);
      const i = y * size + x;
      if (region[i] >= 0 && region[i] !== r) return null;
      if (solution[i] && i !== second) return null;
      region[i] = r;
    }
  }
  while (region.includes(-1)) {
    for (const i of shuffle([...region.keys()], random)) {
      if (region[i] >= 0) continue;
      const near = beside(i, size, size).map((n) => region[n]).filter((r) => r >= 0);
      if (near.length && random() < 0.5) region[i] = near[Math.floor(random() * near.length)];
    }
  }
  return region;
}
export function invent(level: Level, random: Random): Puzzle {
  const { size, stars } = LEVELS[level];
  return until(() => {
    const solution = solutions(model(size, stars, []), 1, random, 3000)?.[0];
    const region = solution && areas(size, stars, solution, random);
    if (!region) return null;
    // While a second answer exists, move one of its stars into another area.
    for (let n = 0; n < 60; n++) {
      const found = solutions(model(size, stars, region), 2, random, 1500);
      if (!found) return null;
      const other = found.find((s) => s.some((v, i) => v !== solution[i]));
      if (!other) return { w: size, h: size, solution, given: solution.map(() => -1), region };
      const moved = shuffle(other.flatMap((v, i) => (v && !solution[i] ? [i] : [])), random).some((i) => {
        const from = region[i];
        for (const to of new Set(shuffle(beside(i, size, size).map((c) => region[c]), random))) {
          if (to === from) continue;
          region[i] = to;
          if (isConnected([...region.keys()].filter((c) => region[c] === from), size, size)) return true;
        }
        region[i] = from;
        return false;
      });
      if (!moved) return null;
    }
    return null;
  });
}
export function make(level: Level, random: Random): Puzzle {
  if (level !== 'hard') return invent(level, random);
  const { size, stars } = LEVELS.hard;
  const letters = turned(BANK[Math.floor(random() * BANK.length)], size, Math.floor(random() * 8));
  const region = letters.map((c) => c.charCodeAt(0) - 97);
  return { w: size, h: size, solution: solutions(model(size, stars, region), 1)![0], given: region.map(() => -1), region };
}
