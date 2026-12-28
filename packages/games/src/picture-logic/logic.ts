import type { Random } from '@gp/game-sdk';

/** 0 unknown, 1 filled, 2 known to be empty. */
export type Mark = 0 | 1 | 2;
export type Level = 'easy' | 'medium' | 'hard';
export const SIZES: Record<Level, number> = { easy: 5, medium: 10, hard: 15 };

export function clue(line: boolean[]): number[] {
  const runs: number[] = [];
  line.forEach((filled, i) => {
    if (!filled) return;
    if (i && line[i - 1]) runs[runs.length - 1]++;
    else runs.push(1);
  });
  return runs;
}

/** Everything that follows for one line. Returns null when the line cannot be completed. */
export function deduce(runs: number[], known: Mark[]): Mark[] | null {
  const n = known.length;
  const full = Array<boolean>(n).fill(false);
  const empty = Array<boolean>(n).fill(false);
  const memo = new Map<number, boolean>();
  const walk = (i: number, j: number): boolean => {
    if (i >= n) return j === runs.length;
    const key = i * 32 + j;
    const old = memo.get(key);
    if (old !== undefined) return old;
    let ok = false;
    if (known[i] !== 1 && walk(i + 1, j)) empty[i] = ok = true;
    const end = i + (runs[j] ?? Infinity);
    if (end <= n && !known.slice(i, end).includes(2) && known[end] !== 1 && walk(end + 1, j + 1)) {
      full.fill(true, i, end);
      if (end < n) empty[end] = true;
      ok = true;
    }
    memo.set(key, ok);
    return ok;
  };
  if (!walk(0, 0)) return null;
  return known.map((_, i) => (full[i] && empty[i] ? 0 : full[i] ? 1 : 2));
}

export interface Clues { rows: number[][]; columns: number[][] }
export function cluesOf(picture: boolean[], size: number): Clues {
  const range = [...Array(size).keys()];
  return {
    rows: range.map((r) => clue(range.map((c) => picture[r * size + c]))),
    columns: range.map((c) => clue(range.map((r) => picture[r * size + c]))),
  };
}

/** Solves line by line, as a person would. Null means that a guess would be needed. */
export function solve({ rows, columns }: Clues): boolean[] | null {
  const size = rows.length;
  const grid: Mark[] = Array(size * size).fill(0);
  for (let changed = true; changed; ) {
    changed = false;
    for (let k = 0; k < size * 2; k++) {
      const cells = Array.from({ length: size }, (_, i) => (k < size ? k * size + i : i * size + k - size));
      const next = deduce(k < size ? rows[k] : columns[k - size], cells.map((c) => grid[c]));
      if (!next) return null;
      next.forEach((mark, i) => {
        if (mark && !grid[cells[i]]) {
          grid[cells[i]] = mark;
          changed = true;
        }
      });
    }
  }
  return grid.includes(0) ? null : grid.map((mark) => mark === 1);
}

/** Draws random blobs until one can be solved without guessing, which also makes the solution unique. */
export function generate(size: number, random: Random): boolean[] {
  for (;;) {
    let picture = Array.from({ length: size * size }, () => random() < 0.56);
    if (size > 5)
      picture = picture.map((filled, i) => {
        let near = 0;
        for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) {
          const x = (i % size) + dx;
          const y = Math.floor(i / size) + dy;
          if (x >= 0 && y >= 0 && x < size && y < size && picture[y * size + x]) near++;
        }
        return near >= 6 || (filled && near >= 4);
      });
    const clues = cluesOf(picture, size);
    if ([...clues.rows, ...clues.columns].some((runs) => !runs.length)) continue;
    if (solve(clues)) return picture;
  }
}

export const isComplete = (marks: Mark[], clues: Clues): boolean => {
  const drawn = cluesOf(marks.map((mark) => mark === 1), clues.rows.length);
  return JSON.stringify(drawn) === JSON.stringify(clues);
};
