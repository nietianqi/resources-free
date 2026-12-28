import { shuffle, type Random } from '@gp/game-sdk';
import { beside, isConnected, isUnique, reach, turned, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';
import { BANK } from './bank.ts';

export const LEVELS: Record<Level, { size: number; largest: number }> = { easy: { size: 5, largest: 4 }, medium: { size: 6, largest: 5 }, hard: { size: 7, largest: 6 } };

/** 1 is water. Numbers stand on islands and give their size. */
export function model(size: number, clue: (string | null)[]): Model {
  const all = [...clue.keys()];
  const heads = all.filter((i) => clue[i]);
  const water = all.length - heads.reduce((sum, i) => sum + Number(clue[i]), 0);
  const checks: Check[] = [];
  for (const i of all) if (i % size < size - 1 && i < size * (size - 1)) {
    const square = [i, i + 1, i + size, i + size + 1];
    checks.push({ cells: square, ok: (v) => square.some((c) => v[c] !== 1) });
  }
  checks.push({ cells: all, ok(v) {
    let wet = 0;
    let first = -1;
    let open = 0;
    for (const i of all) if (v[i] === 1) {
      wet++;
      first = i;
    } else if (v[i] < 0) open++;
    if (wet > water || wet + open < water) return false;
    if (first >= 0) {
      const sea = reach(first, (i) => v[i] !== 0, size, size);
      if (sea.size < water || all.some((i) => v[i] === 1 && !sea.has(i))) return false;
    }
    const mine = new Set<number>();
    for (const head of heads) {
      const n = Number(clue[head]);
      const land = reach(head, (i) => v[i] === 0, size, size);
      if (land.size > n || heads.some((other) => other !== head && land.has(other))) return false;
      if (land.size < n && reach(head, (i) => v[i] !== 1 && (i === head || !clue[i]), size, size).size < n) return false;
      for (const i of land) mine.add(i);
    }
    // Land without a number must still be able to join an island.
    return all.every((i) => v[i] !== 0 || mine.has(i) || heads.some((head) => reach(i, (c) => v[c] !== 1, size, size).has(head)));
  } });
  return { domains: clue.map((c) => (c ? 1 : 3)), checks };
}
export function invent(level: Level, random: Random): Puzzle {
  const { size, largest } = LEVELS[level];
  return until(() => {
    // Start with all water and dig islands where they are needed to break up squares of water.
    const solution = Array<number>(size * size).fill(1);
    const clue = Array<string | null>(size * size).fill(null);
    const owner = Array<number>(size * size).fill(-1);
    const free = (i: number, own: number) => owner[i] < 0 && beside(i, size, size).every((n) => owner[n] < 0 || owner[n] === own);
    let id = 0;
    for (const start of shuffle([...solution.keys()], random)) {
      if (!free(start, -1)) continue;
      const island = [start];
      owner[start] = id;
      const target = 1 + Math.floor(random() * largest);
      while (island.length < target) {
        const edge = [...new Set(island.flatMap((i) => beside(i, size, size)))].filter((i) => free(i, id));
        if (!edge.length) break;
        const next = edge[Math.floor(random() * edge.length)];
        owner[next] = id;
        island.push(next);
      }
      for (const i of island) solution[i] = 0;
      if (!isConnected([...solution.keys()].filter((i) => solution[i]), size, size)) {
        for (const i of island) {
          solution[i] = 1;
          owner[i] = -1;
        }
        continue;
      }
      clue[island[Math.floor(random() * island.length)]] = String(island.length);
      id++;
    }
    for (let i = 0; i < size * (size - 1); i++) if (i % size < size - 1 && solution[i] && solution[i + 1] && solution[i + size] && solution[i + size + 1]) return null;
    return isUnique(model(size, clue), 40) ? { w: size, h: size, solution, given: solution.map(() => -1), clue } : null;
  });
}
export function make(level: Level, random: Random): Puzzle {
  if (level === 'easy') return invent(level, random);
  const { size } = LEVELS[level];
  const board = turned(BANK[level][Math.floor(random() * BANK[level].length)], size, Math.floor(random() * 8));
  return { w: size, h: size, solution: board.map((c) => (c === '#' ? 1 : 0)), given: board.map(() => -1), clue: board.map((c) => (/\d/.test(c) ? c : null)) };
}
