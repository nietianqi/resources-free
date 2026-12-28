import type { Direction, Random } from '@gp/game-sdk';

export interface Tile { id: number; value: number; row: number; col: number; merged?: boolean; fresh?: boolean }
export interface Board { tiles: Tile[]; score: number; nextId: number; won: boolean }
export const SIZE = 4;

export function spawn(board: Board, random: Random): Board {
  const free: [number, number][] = [];
  for (let row = 0; row < SIZE; row++)
    for (let col = 0; col < SIZE; col++)
      if (!board.tiles.some((t) => t.row === row && t.col === col)) free.push([row, col]);
  if (!free.length) return board;
  const [row, col] = free[Math.floor(random() * free.length)];
  const tile: Tile = { id: board.nextId, value: random() < 0.9 ? 2 : 4, row, col, fresh: true };
  return { ...board, tiles: [...board.tiles, tile], nextId: board.nextId + 1 };
}

export const create = (random: Random): Board =>
  spawn(spawn({ tiles: [], score: 0, nextId: 1, won: false }, random), random);

/** Slides every line. Returns null when nothing moves. `gone` lists tiles absorbed by a merge. */
export function slide(board: Board, direction: Direction): { board: Board; gone: Tile[] } | null {
  const vertical = direction === 'up' || direction === 'down';
  const reverse = direction === 'down' || direction === 'right';
  const tiles: Tile[] = [];
  const gone: Tile[] = [];
  let moved = false;
  let score = board.score;
  for (let line = 0; line < SIZE; line++) {
    const inLine = board.tiles
      .filter((t) => (vertical ? t.col : t.row) === line)
      .sort((a, b) => (vertical ? a.row - b.row : a.col - b.col) * (reverse ? -1 : 1));
    let slot = 0;
    let previous: Tile | null = null;
    for (const tile of inLine) {
      const merges: boolean = previous !== null && previous.value === tile.value && !previous.merged;
      const index = merges ? slot - 1 : slot++;
      const at = reverse ? SIZE - 1 - index : index;
      const next: Tile = { id: tile.id, value: tile.value, row: vertical ? at : line, col: vertical ? line : at };
      if (next.row !== tile.row || next.col !== tile.col) moved = true;
      if (merges && previous) {
        previous.value *= 2;
        previous.merged = true;
        score += previous.value;
        gone.push(next);
      } else {
        tiles.push(next);
        previous = next;
      }
    }
  }
  return moved ? { board: { ...board, tiles, score }, gone } : null;
}

export const isStuck = (board: Board): boolean =>
  board.tiles.length === SIZE * SIZE && (['up', 'left'] as const).every((d) => slide(board, d) === null);

export function isBoard(value: unknown): value is Board {
  const b = value as Board | null;
  return !!b && Array.isArray(b.tiles) && b.tiles.length > 0 && Number.isFinite(b.score) && Number.isFinite(b.nextId) &&
    b.tiles.every((t) => [t.id, t.value, t.row, t.col].every(Number.isFinite) && t.row >= 0 && t.row < SIZE && t.col >= 0 && t.col < SIZE);
}
