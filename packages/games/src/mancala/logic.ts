import type { Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
/** Pits 0 to 5 belong to the first player and 7 to 12 to the second. 6 and 13 are their stores. */
export type Board = number[];
export type Side = 0 | 1;
export const STORE = [6, 13] as const;
export const create = (): Board => [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];
export const pits = (side: Side): number[] => Array.from({ length: 6 }, (_, i) => i + side * 7);
export const moves = (board: Board, side: Side): number[] => pits(side).filter((pit) => board[pit] > 0);
export const isOver = (board: Board): boolean => !moves(board, 0).length || !moves(board, 1).length;

export interface Sown { board: Board; /** Where each seed fell. */ path: number[]; again: boolean; captured: number }
export function sow(from: Board, pit: number): Sown {
  const board = [...from];
  const side: Side = pit < 7 ? 0 : 1;
  const path: number[] = [];
  let at = pit;
  for (let left = board[pit], first = true; left > 0; left--) {
    if (first) board[pit] = 0;
    first = false;
    at = (at + 1) % 14;
    if (at === STORE[1 - side]) at = (at + 1) % 14;
    board[at]++;
    path.push(at);
  }
  let captured = 0;
  const facing = 12 - at;
  if (pits(side).includes(at) && board[at] === 1 && board[facing] > 0) {
    captured = board[facing] + 1;
    board[facing] = board[at] = 0;
    board[STORE[side]] += captured;
  }
  return { board, path, again: at === STORE[side], captured };
}
/** When one side has no seeds left, the other side keeps its own. */
export function collect(from: Board): Board {
  const board = [...from];
  for (const side of [0, 1] as const) for (const pit of pits(side)) {
    board[STORE[side]] += board[pit];
    board[pit] = 0;
  }
  return board;
}
const DEPTH: Record<Level, number> = { easy: 1, medium: 3, hard: 8 };
/** The value for the side to move. An extra turn does not hand the move over. */
function search(board: Board, side: Side, depth: number, alpha: number, beta: number): number {
  if (isOver(board)) {
    const end = collect(board);
    return (end[STORE[side]] - end[STORE[1 - side]]) * 10;
  }
  if (!depth) return (board[STORE[side]] - board[STORE[1 - side]]) * 10;
  for (const pit of moves(board, side).reverse()) {
    const next = sow(board, pit);
    const value = next.again ? search(next.board, side, depth - 1, alpha, beta) : -search(next.board, (1 - side) as Side, depth - 1, -beta, -alpha);
    if (value > alpha) alpha = value;
    if (alpha >= beta) break;
  }
  return alpha;
}
export function choosePit(board: Board, side: Side, level: Level, random: Random): number {
  const open = moves(board, side);
  if (level === 'easy' && random() < 0.35) return open[Math.floor(random() * open.length)];
  const rated = open.map((pit) => {
    const next = sow(board, pit);
    const value = next.again ? search(next.board, side, DEPTH[level] - 1, -999, 999) : -search(next.board, (1 - side) as Side, DEPTH[level] - 1, -999, 999);
    return { pit, value: value + random() };
  });
  return rated.reduce((a, b) => (b.value > a.value ? b : a)).pit;
}
