import type { Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
export const SIZES: Record<Level, number> = { easy: 5, medium: 7, hard: 9 };
/** Openings of a tile as bits: up 1, right 2, down 4, left 8. */
export type Tile = number;
export interface Puzzle { size: number; tiles: Tile[]; source: number }
export const turn = (tile: Tile): Tile => ((tile << 1) & 15) | (tile >> 3);

export function neighbor(size: number, cell: number, way: number): number {
  const row = Math.floor(cell / size) + [-1, 0, 1, 0][way];
  const col = (cell % size) + [0, 1, 0, -1][way];
  return row < 0 || col < 0 || row >= size || col >= size ? -1 : row * size + col;
}
/** The pipes of the finished garden: one tree that reaches every cell, so there is no loop and no loose end. */
export function layout(size: number, random: Random): Tile[] {
  const tiles = Array<Tile>(size * size).fill(0);
  const active = [Math.floor(size / 2) * size + Math.floor(size / 2)];
  const reached = new Set(active);
  while (active.length) {
    // Going on from the newest cell makes long pipes, going on from any cell makes branches.
    const at = random() < 0.6 ? active.length - 1 : Math.floor(random() * active.length);
    const cell = active[at];
    const ways = [0, 1, 2, 3].filter((way) => {
      const next = neighbor(size, cell, way);
      return next >= 0 && !reached.has(next);
    });
    if (!ways.length || tiles[cell].toString(2).replaceAll('0', '').length === 3) {
      active.splice(at, 1);
      continue;
    }
    const way = ways[Math.floor(random() * ways.length)];
    const next = neighbor(size, cell, way);
    tiles[cell] |= 1 << way;
    tiles[next] |= 1 << ((way + 2) % 4);
    reached.add(next);
    active.push(next);
  }
  return reached.size === tiles.length ? tiles : layout(size, random);
}
/** Cells that get water: those joined to the source, with both openings facing each other. */
export function wet({ size, tiles, source }: Puzzle): Set<number> {
  const found = new Set([source]);
  for (const cell of found) for (let way = 0; way < 4; way++) {
    if (!(tiles[cell] & (1 << way))) continue;
    const next = neighbor(size, cell, way);
    if (next >= 0 && tiles[next] & (1 << ((way + 2) % 4))) found.add(next);
  }
  return found;
}
export const isDone = (p: Puzzle): boolean => wet(p).size === p.tiles.length;
export function makePuzzle(level: Level, random: Random): Puzzle {
  const size = SIZES[level];
  const finished = layout(size, random);
  for (;;) {
    const tiles = finished.map((tile) => {
      let next = tile;
      for (let n = Math.floor(random() * 4); n > 0; n--) next = turn(next);
      return next;
    });
    const puzzle = { size, tiles, source: Math.floor(size / 2) * size + Math.floor(size / 2) };
    if (wet(puzzle).size < tiles.length / 2) return puzzle;
  }
}
