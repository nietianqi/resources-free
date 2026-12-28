import type { Random } from '@gp/game-sdk';

/** 0 empty, 1 and 2 men of the player and the computer, 3 and 4 their kings. */
export type Piece = 0 | 1 | 2 | 3 | 4;
export type Side = 1 | 2;
export type Level = 'easy' | 'medium' | 'hard';
/** path starts with the square the piece leaves and names every square it lands on. */
export interface Move { path: number[]; taken: number[] }
export const QUIET_LIMIT = 80;

export const opening = (): Piece[] => Array.from({ length: 64 }, (_, i) => (((i >> 3) + i) % 2 === 0 ? 0 : i < 24 ? 2 : i >= 40 ? 1 : 0));
export const sideOf = (piece: Piece): Side | 0 => (piece ? (piece % 2 === 1 ? 1 : 2) : 0);
export const isKing = (piece: Piece): boolean => piece > 2;
export const count = (board: Piece[], side: Side): number => board.filter((piece) => sideOf(piece) === side).length;

function ways(piece: Piece): [number, number][] {
  const up = piece !== 2;
  const down = piece !== 1;
  return [...(up ? [[-1, -1], [-1, 1]] : []), ...(down ? [[1, -1], [1, 1]] : [])] as [number, number][];
}
const at = (row: number, column: number) => (row >= 0 && row < 8 && column >= 0 && column < 8 ? row * 8 + column : -1);

function jumps(board: Piece[], piece: Piece, path: number[], taken: number[], out: Move[]): void {
  const from = path[path.length - 1];
  let more = false;
  for (const [dr, dc] of ways(piece)) {
    const over = at((from >> 3) + dr, (from % 8) + dc);
    const to = at((from >> 3) + dr * 2, (from % 8) + dc * 2);
    if (to < 0 || taken.includes(over) || !board[over] || sideOf(board[over]) === sideOf(piece) || (board[to] && to !== path[0])) continue;
    more = true;
    // A man that reaches the far row becomes a king and stops there.
    if (!isKing(piece) && (to < 8 || to >= 56)) out.push({ path: [...path, to], taken: [...taken, over] });
    else jumps(board, piece, [...path, to], [...taken, over], out);
  }
  if (!more && taken.length) out.push({ path, taken });
}
/** All legal moves. When a capture is possible, only captures are legal, and they go on to the end. */
export function movesFor(board: Piece[], side: Side): Move[] {
  const captures: Move[] = [];
  const steps: Move[] = [];
  board.forEach((piece, i) => {
    if (sideOf(piece) !== side) return;
    jumps(board, piece, [i], [], captures);
    if (captures.length) return;
    for (const [dr, dc] of ways(piece)) {
      const to = at((i >> 3) + dr, (i % 8) + dc);
      if (to >= 0 && !board[to]) steps.push({ path: [i, to], taken: [] });
    }
  });
  return captures.length ? captures : steps;
}
export function apply(board: Piece[], move: Move): Piece[] {
  const next = [...board];
  const to = move.path[move.path.length - 1];
  let piece = next[move.path[0]];
  next[move.path[0]] = 0;
  for (const i of move.taken) next[i] = 0;
  if (piece === 1 && to < 8) piece = 3;
  if (piece === 2 && to >= 56) piece = 4;
  next[to] = piece;
  return next;
}

/** Worth of the board for the computer. */
function worth(board: Piece[]): number {
  let sum = 0;
  let mine = 0;
  let theirs = 0;
  board.forEach((piece, i) => {
    if (!piece) return;
    const row = i >> 3;
    const column = i % 8;
    const centre = column > 1 && column < 6 && row > 1 && row < 6 ? 3 : 0;
    const value = isKing(piece) ? 160 + centre * 2 : 100 + centre + (piece === 1 ? (row === 7 ? 9 : 7 - row) : row === 0 ? 9 : row);
    if (sideOf(piece) === 2) mine += value;
    else theirs += value;
  });
  sum = mine - theirs;
  // Whoever is ahead gains from trading pieces.
  return sum + (sum * 60) / (mine + theirs + 1);
}
function search(board: Piece[], side: Side, depth: number, low: number, high: number, ply: number): number {
  const moves = movesFor(board, side);
  if (!moves.length) return side === 2 ? -10_000 + ply : 10_000 - ply;
  // A pending capture is always played out before the board is judged.
  if (depth <= 0 && !moves[0].taken.length) return worth(board);
  for (const move of moves) {
    const value = search(apply(board, move), side === 2 ? 1 : 2, depth - 1, low, high, ply + 1);
    if (side === 2) low = Math.max(low, value);
    else high = Math.min(high, value);
    if (low >= high) break;
  }
  return side === 2 ? low : high;
}
const DEPTH: Record<Level, number> = { easy: 1, medium: 3, hard: 7 };
export function chooseMove(board: Piece[], level: Level, random: Random): Move {
  const moves = movesFor(board, 2);
  if (moves.length === 1) return moves[0];
  if (level === 'easy' && random() < 0.3) return moves[Math.floor(random() * moves.length)];
  let best = moves[0];
  let value = -Infinity;
  for (const move of moves) {
    // A little chance keeps the games different without giving anything away.
    const worthOf = search(apply(board, move), 1, DEPTH[level] - 1, -Infinity, Infinity, 1) + random() * 3;
    if (worthOf > value) [best, value] = [move, worthOf];
  }
  return best;
}
