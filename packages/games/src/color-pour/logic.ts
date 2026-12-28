import { dailySeed, seeded, shuffle } from '@gp/game-sdk';

/** A tube holds up to four portions, listed from the bottom to the top. */
export type Tube = number[];
export const SIZE = 4;

export const canPour = (from: Tube, to: Tube): boolean =>
  from.length > 0 && to.length < SIZE && (to.length === 0 || to.at(-1) === from.at(-1));

/** Pours as many portions of the top colour as fit. Returns their number. */
export function pour(from: Tube, to: Tube): number {
  if (from === to || !canPour(from, to)) return 0;
  const colour = from.at(-1)!;
  let n = 0;
  while (from.at(-1) === colour && to.length < SIZE) {
    to.push(from.pop()!);
    n++;
  }
  return n;
}
const isPure = (tube: Tube) => tube.every((c) => c === tube[0]);
export const isDone = (tube: Tube): boolean => tube.length === SIZE && isPure(tube);
export const isSolved = (tubes: Tube[]): boolean => tubes.every((tube) => !tube.length || isDone(tube));

/** Depth-first search. Returns the moves, or null when nothing was found within the limit. */
export function solve(start: Tube[], limit = 30_000): [number, number][] | null {
  const seen = new Set<string>();
  const moves: [number, number][] = [];
  const visit = (tubes: Tube[]): boolean => {
    if (isSolved(tubes)) return true;
    const key = tubes.map((tube) => tube.join()).sort().join('|');
    if (seen.has(key) || seen.size >= limit) return false;
    seen.add(key);
    for (let a = 0; a < tubes.length; a++) {
      if (!tubes[a].length || isDone(tubes[a])) continue;
      let triedEmpty = false;
      for (let b = 0; b < tubes.length; b++) {
        if (a === b || !canPour(tubes[a], tubes[b])) continue;
        if (!tubes[b].length) {
          if (triedEmpty || isPure(tubes[a])) continue;
          triedEmpty = true;
        }
        const next = tubes.map((tube) => [...tube]);
        pour(next[a], next[b]);
        moves.push([a, b]);
        if (visit(next)) return true;
        moves.pop();
      }
    }
    return false;
  };
  return visit(start.map((tube) => [...tube])) ? moves : null;
}

export const coloursAt = (level: number): number => Math.min(10, level < 3 ? level + 2 : 5 + Math.floor((level - 3) / 5));

/** The same level looks the same for everyone, and is only used once a solution has been found. */
export function makeLevel(level: number): Tube[] {
  const colours = coloursAt(level);
  for (let attempt = 0; ; attempt++) {
    const random = seeded(dailySeed('color-pour', `${level}/${attempt}`, 1));
    const portions = shuffle(Array.from({ length: colours * SIZE }, (_, i) => i % colours), random);
    const tubes: Tube[] = Array.from({ length: colours }, (_, i) => portions.slice(i * SIZE, (i + 1) * SIZE));
    tubes.push([], []);
    if (!tubes.some(isDone) && solve(tubes)) return tubes;
  }
}

export const isTubes = (value: unknown, level: number): value is Tube[] => {
  if (!Array.isArray(value) || !value.every((t) => Array.isArray(t) && t.length <= SIZE && t.every(Number.isInteger))) return false;
  const colours = coloursAt(level);
  return value.length === colours + 2 && Array.from({ length: colours }, (_, c) => value.flat().filter((v) => v === c).length).every((n) => n === SIZE);
};
