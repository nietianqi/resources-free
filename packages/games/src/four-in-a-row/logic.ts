import type { Random } from '@gp/game-sdk';

export type Disc = 0 | 1 | 2;
export type Level = 'easy' | 'medium' | 'hard';
export const WIDTH = 7;
export const HEIGHT = 6;
/** All 69 lines of four. Row 0 is at the top. */
export const LINES: number[][] = [];
for (let y = 0; y < HEIGHT; y++)
  for (let x = 0; x < WIDTH; x++)
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
      const ex = x + dx * 3;
      const ey = y + dy * 3;
      if (ex >= 0 && ex < WIDTH && ey < HEIGHT) LINES.push([0, 1, 2, 3].map((n) => (y + dy * n) * WIDTH + x + dx * n));
    }

/** The cell a disc falls to, or -1 when the column is full. */
export function landing(board: Disc[], column: number): number {
  for (let y = HEIGHT - 1; y >= 0; y--) if (!board[y * WIDTH + column]) return y * WIDTH + column;
  return -1;
}
export const winner = (board: Disc[]): number[] | null =>
  LINES.find(([a, b, c, d]) => board[a] && board[a] === board[b] && board[a] === board[c] && board[a] === board[d]) ?? null;

const THROUGH = Array.from({ length: WIDTH * HEIGHT }, (_, cell) => LINES.filter((line) => line.includes(cell)));
const winsAt = (board: Disc[], cell: number): boolean => THROUGH[cell].some((line) => line.every((c) => board[c] === board[cell]));

const ORDER = [3, 2, 4, 1, 5, 0, 6];
function judge(board: Disc[], disc: Disc): number {
  let score = 0;
  for (const line of LINES) {
    let mine = 0;
    let theirs = 0;
    for (const cell of line) {
      if (board[cell] === disc) mine++;
      else if (board[cell]) theirs++;
    }
    if (mine && !theirs) score += [0, 1, 5, 22][mine];
    else if (theirs && !mine) score -= [0, 1, 5, 22][theirs];
  }
  return score;
}
function search(board: Disc[], disc: Disc, last: number, depth: number, low: number, high: number): number {
  if (winsAt(board, last)) return -10_000 - depth; // the other side has just won
  if (depth === 0) return judge(board, disc);
  let moved = false;
  for (const column of ORDER) {
    const cell = landing(board, column);
    if (cell < 0) continue;
    moved = true;
    board[cell] = disc;
    low = Math.max(low, -search(board, (3 - disc) as Disc, cell, depth - 1, -high, -low));
    board[cell] = 0;
    if (low >= high) break;
  }
  return moved ? low : 0;
}
const DEPTH: Record<Level, number> = { easy: 1, medium: 3, hard: 6 };

/** Returns a column. */
export function chooseMove(position: Disc[], disc: Disc, level: Level, random: Random): number {
  const board = [...position];
  const open = ORDER.filter((column) => landing(board, column) >= 0);
  if (level === 'easy' && random() < 0.3) return open[Math.floor(random() * open.length)];
  let best = -Infinity;
  let pick = open[0];
  for (const column of open) {
    const cell = landing(board, column);
    board[cell] = disc;
    const value = -search(board, (3 - disc) as Disc, cell, DEPTH[level], -Infinity, 1 - best) + random();
    board[cell] = 0;
    if (value > best) {
      best = value;
      pick = column;
    }
  }
  return pick;
}
