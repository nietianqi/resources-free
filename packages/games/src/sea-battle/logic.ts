import type { Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
export const SIZE = 10;
export const FLEET = [4, 3, 3, 2, 2, 2];
export interface Sea {
  /** Cells of every ship. */
  ships: number[][];
  shots: Set<number>;
}
const cellsAround = (cell: number): number[] => {
  const list: number[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const r = Math.floor(cell / SIZE) + dr;
    const c = (cell % SIZE) + dc;
    if ((dr || dc) && r >= 0 && r < SIZE && c >= 0 && c < SIZE) list.push(r * SIZE + c);
  }
  return list;
};
export const beside = (cell: number): number[] => cellsAround(cell).filter((other) => other % SIZE === cell % SIZE || Math.floor(other / SIZE) === Math.floor(cell / SIZE));
/** Cells of a ship from its first cell, or null when it does not fit on the sea. */
export function span(first: number, length: number, upright: boolean): number[] | null {
  const at = upright ? Math.floor(first / SIZE) : first % SIZE;
  return at + length > SIZE ? null : Array.from({ length }, (_, i) => first + i * (upright ? SIZE : 1));
}
/** Ships never touch, not even at the corners. */
export function placeFleet(random: Random): number[][] {
  for (;;) {
    const ships: number[][] = [];
    const taken = new Set<number>();
    for (const length of FLEET) {
      for (let tries = 0; tries < 200; tries++) {
        const cells = span(Math.floor(random() * SIZE * SIZE), length, random() < 0.5);
        if (!cells || cells.some((cell) => taken.has(cell))) continue;
        ships.push(cells);
        for (const cell of cells) for (const near of [cell, ...cellsAround(cell)]) taken.add(near);
        break;
      }
    }
    if (ships.length === FLEET.length) return ships;
  }
}
export const newSea = (random: Random): Sea => ({ ships: placeFleet(random), shots: new Set() });
export const isSunk = (sea: Sea, ship: number[]): boolean => ship.every((cell) => sea.shots.has(cell));
export const allSunk = (sea: Sea): boolean => sea.ships.every((ship) => isSunk(sea, ship));
export type Result = 'miss' | 'hit' | 'sunk';
/** Around a sunk ship there can be no other, so that water is marked as well. */
export function fire(sea: Sea, cell: number): Result {
  sea.shots.add(cell);
  const ship = sea.ships.find((cells) => cells.includes(cell));
  if (!ship) return 'miss';
  if (!isSunk(sea, ship)) return 'hit';
  for (const part of ship) for (const near of cellsAround(part)) sea.shots.add(near);
  return 'sunk';
}
/** Uses only what a person would see: misses, hits and sunk ships. */
export function chooseShot(sea: Sea, level: Level, random: Random): number {
  const open = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((cell) => !sea.shots.has(cell));
  const any = (list: number[]) => list[Math.floor(random() * list.length)];
  const wounded = sea.ships.filter((ship) => !isSunk(sea, ship)).flatMap((ship) => ship.filter((cell) => sea.shots.has(cell)));
  if (level === 'easy') return wounded.length && random() < 0.5 ? any(wounded.flatMap(beside).filter((c) => !sea.shots.has(c)).concat(any(open))) : any(open);
  const left = sea.ships.filter((ship) => !isSunk(sea, ship)).map((ship) => ship.length);
  // Counts in how many ways the remaining ships could lie on each cell.
  const weight = new Map<number, number>();
  for (const length of left) for (const upright of [false, true]) for (let first = 0; first < SIZE * SIZE; first++) {
    const cells = span(first, length, upright);
    if (!cells || cells.some((cell) => sea.shots.has(cell) && !wounded.includes(cell))) continue;
    const hits = cells.filter((cell) => wounded.includes(cell)).length;
    if (wounded.length && !hits) continue;
    for (const cell of cells) if (!sea.shots.has(cell)) weight.set(cell, (weight.get(cell) ?? 0) + 40 ** hits);
  }
  if (level === 'medium' && !wounded.length) return any(open);
  const top = Math.max(...weight.values());
  return any([...weight].filter(([, value]) => value === top).map(([cell]) => cell));
}
