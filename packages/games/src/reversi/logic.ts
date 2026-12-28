import type { Random } from '@gp/game-sdk';

/** 0 empty, 1 the player (dark), 2 the computer (light). */
export type Disc = 0 | 1 | 2;
export type Level = 'easy' | 'medium' | 'hard';
export const other = (disc: Disc): Disc => (3 - disc) as Disc;

export function opening(): Disc[] {
  const board: Disc[] = Array(64).fill(0);
  board[27] = board[36] = 2;
  board[28] = board[35] = 1;
  return board;
}

/** Discs that turn when `disc` is placed. Empty when the move is not allowed. */
export function flips(board: Disc[], cell: number, disc: Disc): number[] {
  if (board[cell]) return [];
  const turned: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const line: number[] = [];
      let x = (cell % 8) + dx;
      let y = (cell >> 3) + dy;
      while (x >= 0 && y >= 0 && x < 8 && y < 8 && board[y * 8 + x] === 3 - disc) {
        line.push(y * 8 + x);
        x += dx;
        y += dy;
      }
      if (line.length && x >= 0 && y >= 0 && x < 8 && y < 8 && board[y * 8 + x] === disc) turned.push(...line);
    }
  return turned;
}
export const movesFor = (board: Disc[], disc: Disc): number[] => board.flatMap((_, i) => (flips(board, i, disc).length ? [i] : []));

export function put(board: Disc[], cell: number, disc: Disc): Disc[] {
  const next = [...board];
  for (const i of [cell, ...flips(board, cell, disc)]) next[i] = disc;
  return next;
}
export const total = (board: Disc[], disc: Disc): number => board.filter((d) => d === disc).length;

// Corners are safe for ever. The cells beside them give them away.
const WEIGHTS = [
  [120, -20, 18, 6], [-20, -45, -4, -4], [18, -4, 12, 3], [6, -4, 3, 2],
];
const weight = Array.from({ length: 64 }, (_, i) => WEIGHTS[Math.min(i >> 3, 7 - (i >> 3))][Math.min(i % 8, 7 - (i % 8))]);

function judge(board: Disc[], disc: Disc): number {
  let score = 0;
  board.forEach((d, i) => {
    if (d) score += d === disc ? weight[i] : -weight[i];
  });
  return score + 9 * (movesFor(board, disc).length - movesFor(board, other(disc)).length);
}

function search(board: Disc[], disc: Disc, depth: number, low: number, high: number, passed = false): number {
  const moves = movesFor(board, disc);
  if (!moves.length) {
    if (passed) return (total(board, disc) - total(board, other(disc))) * 1000;
    return -search(board, other(disc), depth, -high, -low, true);
  }
  if (depth <= 0) return judge(board, disc);
  for (const cell of moves.sort((a, b) => weight[b] - weight[a])) {
    low = Math.max(low, -search(put(board, cell, disc), other(disc), depth - 1, -high, -low));
    if (low >= high) break;
  }
  return low;
}

export function chooseMove(board: Disc[], disc: Disc, level: Level, random: Random): number {
  const moves = movesFor(board, disc);
  if (level === 'easy' && random() < 0.45) return moves[Math.floor(random() * moves.length)];
  const left = total(board, 0);
  const depth = level === 'easy' ? 0 : level === 'medium' ? 1 : left <= 9 ? 9 : 3;
  let best = -Infinity;
  let pick = moves[0];
  for (const cell of moves) {
    const next = put(board, cell, disc);
    const value = (level === 'easy' ? flips(board, cell, disc).length : -search(next, other(disc), depth, -Infinity, -best)) + random() * 0.5;
    if (value > best) {
      best = value;
      pick = cell;
    }
  }
  return pick;
}
