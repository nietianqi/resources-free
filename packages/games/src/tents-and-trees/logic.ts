import { shuffle, type Random } from '@gp/game-sdk';
import { around, beside, columnsOf, countCheck, isUnique, rowsOf, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; tents: number }> = { easy: { size: 6, tents: 7 }, medium: { size: 8, tents: 12 }, hard: { size: 10, tents: 20 } };

/** Can every tree have a tent of its own beside it? */
export function pairs(trees: number[], tents: number[], size: number): boolean {
  const owner = new Map<number, number>();
  const seat = (tree: number, seen: Set<number>): boolean => beside(tree, size, size).some((c) => {
    if (!tents.includes(c) || seen.has(c)) return false;
    seen.add(c);
    if (owner.has(c) && !seat(owner.get(c)!, seen)) return false;
    owner.set(c, tree);
    return true;
  });
  return trees.length === tents.length && trees.every((tree) => seat(tree, new Set()));
}
export function model(size: number, trees: number[], top: number[], left: number[]): Model {
  const all = [...Array(size * size).keys()];
  const near = new Set(trees.flatMap((t) => beside(t, size, size)));
  const checks: Check[] = [...columnsOf(size, size).map((cells, i) => countCheck(cells, top[i])), ...rowsOf(size, size).map((cells, i) => countCheck(cells, left[i]))];
  for (const i of all) for (const n of around(i, size, size)) if (n > i) checks.push({ cells: [i, n], ok: (v) => v[i] !== 1 || v[n] !== 1 });
  for (const tree of trees) {
    const cells = beside(tree, size, size);
    checks.push({ cells, ok: (v) => cells.some((c) => v[c] !== 0) });
  }
  checks.push({ cells: all, late: true, ok: (v) => all.some((i) => v[i] < 0) || pairs(trees, all.filter((i) => v[i] === 1), size) });
  return { domains: all.map((i) => (near.has(i) && !trees.includes(i) ? 3 : 1)), checks };
}
export function make(level: Level, random: Random): Puzzle {
  const { size, tents: count } = LEVELS[level];
  return until(() => {
    const solution = Array<number>(size * size).fill(0);
    const trees: number[] = [];
    let placed = 0;
    for (const i of shuffle([...solution.keys()], random)) {
      if (placed === count) break;
      if (trees.includes(i) || around(i, size, size).some((n) => solution[n])) continue;
      const [tree] = shuffle(beside(i, size, size).filter((n) => !solution[n] && !trees.includes(n)), random);
      if (tree === undefined) continue;
      solution[i] = 1;
      trees.push(tree);
      placed++;
    }
    if (placed < count) return null;
    const sum = (cells: number[]) => cells.reduce((n, c) => n + solution[c], 0);
    const top = columnsOf(size, size).map(sum);
    const left = rowsOf(size, size).map(sum);
    if (!isUnique(model(size, trees, top, left), 300)) return null;
    return { w: size, h: size, solution, given: solution.map(() => -1), wall: solution.map((_, i) => (trees.includes(i) ? 'tree' : null)), top, left };
  });
}
