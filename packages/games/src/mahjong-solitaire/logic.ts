import { shuffle, type Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
/** Position in half tiles, so a tile may lie across two others. */
export interface Tile { x: number; y: number; z: number; kind: number; gone: boolean }
/** 0–8 circles, 9–17 sticks, 18–26 characters, 27–33 winds and dragons. */
export const KINDS = 34;

/** Every layer is a list of rows: [y, first x, number of tiles], all in half tiles. */
const LAYERS: Record<Level, [number, number, number][][]> = {
  easy: [
    [[0, 2, 5], [2, 0, 7], [4, 0, 7], [6, 0, 7], [8, 0, 7], [10, 0, 7], [12, 2, 5]],
    [[2, 4, 3], [4, 3, 4], [6, 2, 5], [8, 3, 4], [10, 4, 3]],
    [[5, 5, 2], [7, 5, 2]],
  ],
  medium: [
    [[0, 2, 6], [2, 0, 8], [4, 0, 8], [6, 0, 8], [8, 0, 8], [10, 0, 8], [12, 0, 8], [14, 2, 6]],
    [[2, 4, 4], [4, 2, 6], [6, 2, 6], [8, 2, 6], [10, 2, 6], [12, 4, 4]],
    [[5, 5, 3], [7, 5, 3], [9, 5, 3]],
    [[7, 7, 1]],
  ],
  hard: [
    [[0, 0, 8], [2, 0, 8], [4, 0, 8], [6, 0, 8], [8, 0, 8], [10, 0, 8], [12, 0, 8], [14, 0, 8]],
    [[2, 2, 6], [4, 2, 6], [6, 2, 6], [8, 2, 6], [10, 2, 6], [12, 2, 6]],
    [[4, 4, 4], [6, 4, 4], [8, 4, 4], [10, 4, 4]],
    [[6, 6, 2], [8, 6, 2]],
  ],
};
export const SIZE: Record<Level, [number, number]> = { easy: [7, 7], medium: [8, 8], hard: [8, 8] };
export const places = (level: Level): Omit<Tile, 'kind' | 'gone'>[] => LAYERS[level].flatMap((rows, z) => rows.flatMap(([y, x, n]) => Array.from({ length: n }, (_, i) => ({ x: x + i * 2, y, z }))));

type Spot = Pick<Tile, 'x' | 'y' | 'z'>;
/** Free means nothing on top and at least one long side open. */
export function isFree(spot: Spot, others: Spot[]): boolean {
  let [left, right] = [false, false];
  for (const o of others) {
    if (o === spot) continue;
    const dy = Math.abs(o.y - spot.y);
    if (dy > 1) continue;
    if (o.z === spot.z + 1 && Math.abs(o.x - spot.x) < 2) return false;
    if (o.z !== spot.z) continue;
    if (o.x === spot.x - 2) left = true;
    if (o.x === spot.x + 2) right = true;
  }
  return !(left && right);
}
export const alive = (tiles: Tile[]): Tile[] => tiles.filter((tile) => !tile.gone);
export const free = (tiles: Tile[]): Tile[] => {
  const rest = alive(tiles);
  return rest.filter((tile) => isFree(tile, rest));
};

/** Takes the pile apart in pairs of free tiles and gives each pair one kind. That order is a solution. */
function dress(tiles: Tile[], pairs: number[], random: Random): boolean {
  for (let attempt = 0; attempt < 300; attempt++) {
    const kinds = shuffle(pairs, random);
    let rest = alive(tiles);
    while (rest.length) {
      const open = shuffle(rest.filter((tile) => isFree(tile, rest)), random);
      if (open.length < 2) break;
      open[0].kind = open[1].kind = kinds[rest.length / 2 - 1];
      rest = rest.filter((tile) => tile !== open[0] && tile !== open[1]);
    }
    if (!rest.length) return true;
  }
  return false;
}
export function create(level: Level, random: Random): Tile[] {
  const tiles = places(level).map((place) => ({ ...place, kind: 0, gone: false }));
  // Every kind comes twice or four times, so there is always a partner.
  const order = shuffle([...Array(KINDS).keys()], random);
  const pairs = Array.from({ length: tiles.length / 2 }, (_, i) => order[i % KINDS]);
  while (!dress(tiles, pairs, random));
  return tiles;
}
export function pairOf(tiles: Tile[]): [Tile, Tile] | null {
  const open = free(tiles);
  for (const a of open) for (const b of open) if (a !== b && a.kind === b.kind) return [a, b];
  return null;
}
export function take(tiles: Tile[], a: Tile, b: Tile): boolean {
  if (a === b || a.gone || b.gone || a.kind !== b.kind) return false;
  const rest = alive(tiles);
  if (!isFree(a, rest) || !isFree(b, rest)) return false;
  a.gone = b.gone = true;
  return true;
}
/** Deals the faces that are left again, in a way that can be solved. Stacked leftovers are first laid out flat. */
export function reshuffle(tiles: Tile[], level: Level, random: Random): void {
  const rest = alive(tiles);
  const count = new Map<number, number>();
  for (const tile of rest) count.set(tile.kind, (count.get(tile.kind) ?? 0) + 1);
  const pairs = [...count].flatMap(([kind, n]) => Array<number>(n / 2).fill(kind));
  if (dress(tiles, pairs, random)) return;
  const [columns, rows] = SIZE[level];
  const spots = Array.from({ length: columns * rows }, (_, i) => ({ x: (i % columns) * 2, y: Math.floor(i / columns) * 2, z: 0 }));
  const middle = spots.sort((a, b) => Math.hypot(a.x - columns + 1, a.y - rows + 1) - Math.hypot(b.x - columns + 1, b.y - rows + 1));
  rest.forEach((tile, i) => Object.assign(tile, middle[i % middle.length], { z: Math.floor(i / middle.length) }));
  dress(tiles, pairs, random);
}
export function isTiles(value: unknown, level: Level): value is Tile[] {
  const list = value as Tile[];
  return Array.isArray(list) && list.length === places(level).length && list.every((o) => o && [o.x, o.y, o.z, o.kind].every((n) => Number.isInteger(n) && n >= 0) && o.kind < KINDS && typeof o.gone === 'boolean') && alive(list).length % 2 === 0;
}
