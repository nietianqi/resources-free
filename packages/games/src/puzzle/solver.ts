import { shuffle, type Random } from '@gp/game-sdk';

/** A rule over some cells. `ok` sees -1 for a cell that is still open and may only say no when the rule can no longer be kept. */
export interface Check { cells: number[]; ok(values: ArrayLike<number>): boolean; /** Costly rules are only tested, not used to narrow the choices. */ late?: boolean }
export interface Model {
  /** One bit for each value a cell may have. */
  domains: number[];
  /** Lists of cells that must all differ. */
  different?: number[][];
  checks?: Check[];
}
const bits = (n: number): number => {
  let count = 0;
  for (; n; n &= n - 1) count++;
  return count;
};
/** Bits for the values from `low` to `high`. */
export const range = (low: number, high: number): number => (1 << (high + 1)) - (1 << low);

/** Finds up to `limit` solutions. Returns null when the budget runs out first, so the answer is unknown. */
export function solutions(model: Model, limit = 2, random?: Random, budget = 4000): number[][] | null {
  const size = model.domains.length;
  const groups = model.different ?? [];
  const checks = model.checks ?? [];
  const groupsOf: number[][] = Array.from({ length: size }, () => []);
  const checksOf: number[][] = Array.from({ length: size }, () => []);
  groups.forEach((group, g) => group.forEach((cell) => groupsOf[cell].push(g)));
  checks.forEach((check, c) => check.cells.forEach((cell) => checksOf[cell].push(c)));
  // A group with as many cells as values has a place for every value.
  const full = groups.map((group) => bits(group.reduce((all, cell) => all | model.domains[cell], 0)) === group.length);
  const found: number[][] = [];
  let nodes = 0;
  let spent = false;

  const settle = (domains: Int32Array, values: Int8Array, start: number[], every: boolean): boolean => {
    const queue = start;
    const dirty = new Set<number>(every ? checks.keys() : []);
    const touched = new Set<number>(every ? groups.keys() : []);
    const cut = (cell: number, left: number): boolean => {
      if (left === domains[cell]) return true;
      domains[cell] = left;
      if (!left) return false;
      for (const g of groupsOf[cell]) touched.add(g);
      if (!(left & (left - 1)) && values[cell] < 0) {
        values[cell] = 31 - Math.clz32(left);
        queue.push(cell);
      }
      return true;
    };
    for (;;) {
      while (queue.length) {
        const cell = queue.pop()!;
        for (const g of groupsOf[cell]) for (const other of groups[g]) if (other !== cell && !cut(other, domains[other] & ~(1 << values[cell]))) return false;
        for (const c of checksOf[cell]) dirty.add(c);
      }
      if (touched.size) {
        const [g] = touched;
        touched.delete(g);
        if (!full[g]) continue;
        let once = 0;
        let twice = 0;
        for (const cell of groups[g]) {
          twice |= once & domains[cell];
          once |= domains[cell];
        }
        if (bits(once) < groups[g].length) return false;
        once &= ~twice;
        if (once) for (const cell of groups[g]) {
          const own = domains[cell] & once;
          if (own && values[cell] < 0 && !cut(cell, own & -own)) return false;
        }
        continue;
      }
      if (!dirty.size) return true;
      const [c] = dirty;
      dirty.delete(c);
      const check = checks[c];
      if (!check.ok(values)) return false;
      if (check.late) continue;
      for (const cell of check.cells) {
        if (values[cell] >= 0) continue;
        let left = domains[cell];
        for (let rest = left; rest; rest &= rest - 1) {
          values[cell] = 31 - Math.clz32(rest & -rest);
          if (!check.ok(values)) left &= ~(rest & -rest);
        }
        values[cell] = -1;
        if (!cut(cell, left)) return false;
      }
    }
  };
  const go = (domains: Int32Array, values: Int8Array): void => {
    let pick = -1;
    let least = 99;
    const from = random ? Math.floor(random() * size) : 0;
    for (let k = 0; k < size && least > 2; k++) {
      const cell = (k + from) % size;
      if (values[cell] >= 0) continue;
      const n = bits(domains[cell]);
      if (n < least) [pick, least] = [cell, n];
    }
    if (pick < 0) {
      found.push([...values]);
      return;
    }
    let choices: number[] = [];
    for (let rest = domains[pick]; rest; rest &= rest - 1) choices.push(rest & -rest);
    if (random) choices = shuffle(choices, random);
    for (const bit of choices) {
      if (++nodes > budget) spent = true;
      if (spent || found.length >= limit) return;
      const nextDomains = domains.slice();
      const nextValues = values.slice();
      nextDomains[pick] = bit;
      nextValues[pick] = 31 - Math.clz32(bit);
      if (settle(nextDomains, nextValues, [pick], false)) go(nextDomains, nextValues);
    }
  };
  const domains = Int32Array.from(model.domains);
  const values = Int8Array.from(model.domains, (d) => (d && !(d & (d - 1)) ? 31 - Math.clz32(d) : -1));
  if (domains.every(Boolean) && settle(domains, values, [...values.keys()].filter((i) => values[i] >= 0), true)) go(domains, values);
  return spent && found.length < limit ? null : found;
}
export const isUnique = (model: Model, budget?: number): boolean => solutions(model, 2, undefined, budget)?.length === 1;

/** The same puzzle with some cells filled in. */
export const withGiven = (model: Model, given: number[]): Model => ({ ...model, domains: model.domains.map((d, i) => (given[i] >= 0 ? 1 << given[i] : d)) });

/** Drops items one by one for as long as the rest still works. */
export function thin<T>(items: T[], works: (rest: T[]) => boolean, random: Random, least = 0, tries = Infinity): T[] {
  let kept = items;
  for (const item of shuffle(items, random)) {
    if (kept.length <= least || tries-- <= 0) break;
    const rest = kept.filter((other) => other !== item);
    if (works(rest)) kept = rest;
  }
  return kept;
}
/** Chooses which cells to fill in at the start: as few as possible, but at least `least`, and only one solution. */
export function giveCells(model: Model, solution: number[], random: Random, least = 0, budget = 600): number[] {
  const given = (cells: number[]) => {
    const out = solution.map(() => -1);
    for (const cell of cells) out[cell] = solution[cell];
    return out;
  };
  const open = solution.flatMap((_, i) => (bits(model.domains[i]) > 1 ? [i] : []));
  if (!least && isUnique(model, budget)) return given([]);
  return given(thin(open, (rest) => isUnique(withGiven(model, given(rest)), budget), random, least));
}

// ---- Grids ----
export const beside = (i: number, w: number, h: number): number[] => {
  const x = i % w;
  const y = Math.floor(i / w);
  return [...(y ? [i - w] : []), ...(x ? [i - 1] : []), ...(x < w - 1 ? [i + 1] : []), ...(y < h - 1 ? [i + w] : [])];
};
/** The up to eight cells around one. */
export const around = (i: number, w: number, h: number): number[] => {
  const out: number[] = [];
  const x = i % w;
  const y = Math.floor(i / w);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
    if ((dx || dy) && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) out.push((y + dy) * w + x + dx);
  return out;
};
export const rowsOf = (w: number, h: number): number[][] => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => y * w + x));
export const columnsOf = (w: number, h: number): number[][] => Array.from({ length: w }, (_, x) => Array.from({ length: h }, (_, y) => y * w + x));
export const linesOf = (w: number, h = w): number[][] => [...rowsOf(w, h), ...columnsOf(w, h)];
export const cellsOfRegions = (region: number[]): number[][] => {
  const out: number[][] = [];
  region.forEach((r, i) => (out[r] ??= []).push(i));
  return out;
};
/** All cells that can be reached from `start` through cells that `open` lets through. */
export function reach(start: number, open: (i: number) => boolean, w: number, h: number): Set<number> {
  const seen = new Set([start]);
  for (const cell of seen) for (const next of beside(cell, w, h)) if (open(next)) seen.add(next);
  return seen;
}
export const isConnected = (cells: number[], w: number, h: number): boolean => {
  const inside = new Set(cells);
  return !cells.length || reach(cells[0], (i) => inside.has(i), w, h).size === cells.length;
};
/** Exactly `count` cells of a line have the value 1. */
export const countCheck = (cells: number[], count: number): Check => ({
  cells,
  ok(values) {
    let on = 0;
    let open = 0;
    for (const cell of cells) {
      if (values[cell] === 1) on++;
      else if (values[cell] < 0) open++;
    }
    return on <= count && on + open >= count;
  },
});
/** Cuts a grid into connected pieces of the given largest size. Small leftovers stay as they are. */
export function cutUp(w: number, h: number, largest: number, random: Random, smallest = 2): number[] {
  const region = Array<number>(w * h).fill(-1);
  const pieces: number[][] = [];
  for (const start of shuffle([...region.keys()], random)) {
    if (region[start] >= 0) continue;
    const piece = [start];
    region[start] = pieces.length;
    const target = smallest + Math.floor(random() * (largest - smallest + 1));
    while (piece.length < target) {
      const edge = [...new Set(piece.flatMap((i) => beside(i, w, h)).filter((i) => region[i] < 0))];
      if (!edge.length) break;
      const next = edge[Math.floor(random() * edge.length)];
      region[next] = pieces.length;
      piece.push(next);
    }
    pieces.push(piece);
  }
  return region;
}
/** Runs `make` until it gives a result. */
export function until<T>(make: () => T | null, tries = 5000): T {
  for (let n = 0; n < tries; n++) {
    const made = make();
    if (made) return made;
  }
  throw new Error('No puzzle found');
}
/** Turns and mirrors a square board. `way` runs from 0 to 7. */
export function turned<T>(cells: ArrayLike<T>, size: number, way: number): T[] {
  return Array.from({ length: size * size }, (_, i) => {
    let x = i % size;
    let y = Math.floor(i / size);
    if (way & 1) x = size - 1 - x;
    if (way & 2) y = size - 1 - y;
    if (way & 4) [x, y] = [y, x];
    return cells[y * size + x];
  });
}
