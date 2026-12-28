import type { Random } from '@gp/game-sdk';

export const SIZE = 8;
/** Each piece is a list of rows. */
export const PIECES = [
  ['#'], ['##'], ['#', '#'], ['###'], ['#', '#', '#'], ['####'], ['#', '#', '#', '#'], ['#####'], ['#', '#', '#', '#', '#'],
  ['##', '##'], ['###', '###', '###'], ['###', '###'], ['##', '##', '##'],
  ['#.', '##'], ['.#', '##'], ['##', '#.'], ['##', '.#'],
  ['#..', '#..', '###'], ['..#', '..#', '###'], ['###', '#..', '#..'], ['###', '..#', '..#'],
  ['##.', '.##'], ['.##', '##.'], ['###', '.#.'], ['.#.', '###'],
  ['#.', '#.', '##'], ['.#', '.#', '##'],
];
export interface Piece { shape: number; colour: number }
/** Colour of each cell. 0 is free. */
export type Board = number[];

export const cellsOf = (shape: number): [number, number][] =>
  PIECES[shape].flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[x, y] as [number, number]] : [])));

export const fits = (board: Board, shape: number, x: number, y: number): boolean =>
  cellsOf(shape).every(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < SIZE && y + dy < SIZE && !board[(y + dy) * SIZE + x + dx]);

export const hasRoom = (board: Board, shape: number): boolean =>
  board.some((_, i) => fits(board, shape, i % SIZE, Math.floor(i / SIZE)));

/** Full rows and columns, as lists of cells. */
export function fullLines(board: Board): number[][] {
  const range = [...Array(SIZE).keys()];
  return [...range.map((y) => range.map((x) => y * SIZE + x)), ...range.map((x) => range.map((y) => y * SIZE + x))].filter((line) => line.every((i) => board[i]));
}

export function place(board: Board, piece: Piece, x: number, y: number, combo: number): { board: Board; cleared: number[]; points: number; combo: number } {
  const next = [...board];
  const cells = cellsOf(piece.shape);
  for (const [dx, dy] of cells) next[(y + dy) * SIZE + x + dx] = piece.colour;
  const lines = fullLines(next);
  const cleared = [...new Set(lines.flat())];
  for (const i of cleared) next[i] = 0;
  const after = lines.length ? combo + 1 : 0;
  return { board: next, cleared, points: cells.length + 10 * lines.length * lines.length * Math.max(1, after), combo: after };
}

/** Three new pieces. At least one of them can be placed, unless not even a single cell is free. */
export function deal(board: Board, random: Random): Piece[] {
  const make = (): Piece => ({ shape: Math.floor(random() * PIECES.length), colour: 1 + Math.floor(random() * 6) });
  for (let attempt = 0; attempt < 60; attempt++) {
    const pieces = [make(), make(), make()];
    if (pieces.some((piece) => hasRoom(board, piece.shape))) return pieces;
  }
  return [{ shape: 0, colour: 1 }, make(), make()];
}
