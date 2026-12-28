import { dailySeed, seeded, type Random } from '@gp/game-sdk';

export const TRAY = 7;
export const KINDS = 12;
/** Positions are in half tiles, so that layers can sit between the tiles below. */
export const COLUMNS = 14;
export const ROWS = 16;
export interface Tile { id: number; x: number; y: number; z: number; kind: number }

const covers = (a: Tile, b: Tile) => a.z > b.z && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
export const isFree = (tile: Tile, board: Tile[]): boolean => !board.some((other) => covers(other, tile));

/** Adds a tile beside its equals and takes three of a kind out. */
export function addToTray(tray: number[], kind: number): { tray: number[]; matched: boolean } {
  const at = tray.lastIndexOf(kind);
  const next = [...tray];
  next.splice(at < 0 ? next.length : at + 1, 0, kind);
  if (next.filter((k) => k === kind).length < 3) return { tray: next, matched: false };
  return { tray: next.filter((k) => k !== kind), matched: true };
}

export const kindsAt = (level: number): number => Math.min(KINDS, 4 + level);
export const tilesAt = (level: number): number => Math.min(108, 12 + level * 9);

function stack(count: number, random: Random): Tile[] {
  const tiles: Tile[] = [];
  const layers = Math.min(6, 2 + Math.floor(count / 24));
  for (let z = 0; tiles.length < count && z < 12; z++) {
    // Upper layers are smaller and shifted by half a tile. Every layer is symmetrical.
    const inset = Math.min(2, Math.floor(z / 2)) * 2 + (z % 2);
    const places: [number, number][] = [];
    for (let y = inset; y <= ROWS - 2 - inset; y += 2) for (let x = inset; x < COLUMNS / 2; x += 2) places.push([x, y]);
    const want = Math.ceil(count / layers);
    let added = 0;
    while (places.length && added < want && tiles.length < count) {
      const [[x, y]] = places.splice(Math.floor(random() * places.length), 1);
      for (const px of new Set([x, COLUMNS - 2 - x])) {
        if (tiles.length >= count || tiles.some((t) => t.z === z && Math.abs(t.x - px) < 2 && Math.abs(t.y - y) < 2)) continue;
        tiles.push({ id: tiles.length, x: px, y, z, kind: 0 });
        added++;
      }
    }
  }
  return tiles.slice(0, tiles.length - (tiles.length % 3));
}

/**
 * Tiles get their pictures in an order in which the board can be cleared, so every level has a solution.
 * `order` is that solution. It never needs more than five places in the tray.
 */
export function makeLevel(level: number): { tiles: Tile[]; order: number[] } {
  const random = seeded(dailySeed('triple-tiles', String(level), 1));
  const tiles = stack(tilesAt(level), random);
  const left = [...tiles];
  const order: Tile[] = [];
  while (left.length) {
    const free = left.filter((tile) => isFree(tile, left));
    const tile = free[Math.floor(random() * free.length)];
    left.splice(left.indexOf(tile), 1);
    order.push(tile);
  }
  const kinds: number[] = Array.from({ length: tiles.length / 3 }, (_, i) => i % kindsAt(level)).flatMap((k) => [k, k, k]);
  const holds = (list: number[]) => {
    let tray: number[] = [];
    return list.every((kind) => {
      tray = addToTray(tray, kind).tray;
      return tray.length <= 5;
    });
  };
  // Mix neighbouring triples as long as the solution still works.
  for (let n = 0; n < tiles.length * Math.min(12, level * 3); n++) {
    const a = Math.floor(random() * kinds.length);
    const b = Math.min(kinds.length - 1, a + 1 + Math.floor(random() * 5));
    [kinds[a], kinds[b]] = [kinds[b], kinds[a]];
    if (!holds(kinds)) [kinds[a], kinds[b]] = [kinds[b], kinds[a]];
  }
  order.forEach((tile, i) => (tile.kind = kinds[i]));
  return { tiles, order: order.map((tile) => tile.id) };
}
