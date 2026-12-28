import type { Direction, Random } from '@gp/game-sdk';

export interface Puzzle { size: number; tiles: number[] } // 0 is the gap

export const isSolved = ({ tiles }: Puzzle): boolean => tiles.every((v, i) => v === (i + 1) % tiles.length);

/** Slides the pressed tile, and any between it and the gap. Returns the number of tiles moved. */
export function press(puzzle: Puzzle, index: number): number {
  const { size, tiles } = puzzle;
  const gap = tiles.indexOf(0);
  if (index === gap || index < 0 || index >= tiles.length) return 0;
  const sameRow = Math.floor(index / size) === Math.floor(gap / size);
  if (!sameRow && index % size !== gap % size) return 0;
  const step = (sameRow ? 1 : size) * Math.sign(index - gap);
  let moved = 0;
  for (let at = gap; at !== index; at += step) {
    tiles[at] = tiles[at + step];
    moved++;
  }
  tiles[index] = 0;
  return moved;
}

/** Moves the tile next to the gap in the given direction. */
export function push(puzzle: Puzzle, direction: Direction): number {
  const { size, tiles } = puzzle;
  const gap = tiles.indexOf(0);
  const x = gap % size;
  if ((direction === 'left' && x === size - 1) || (direction === 'right' && x === 0)) return 0;
  return press(puzzle, gap + { left: 1, right: -1, up: size, down: -size }[direction]);
}

/** Shuffles with real moves from the solved board, so every deal can be solved. */
export function create(size: number, random: Random): Puzzle {
  const puzzle: Puzzle = { size, tiles: Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size)) };
  do {
    for (let i = 0; i < size ** 4; i++) {
      const gap = puzzle.tiles.indexOf(0);
      const line = Math.floor(random() * size);
      press(puzzle, random() < 0.5 ? Math.floor(gap / size) * size + line : line * size + (gap % size));
    }
  } while (isSolved(puzzle));
  return puzzle;
}
