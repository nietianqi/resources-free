import type { Direction, Random } from '@gp/game-sdk';

/** # wall, . goal, $ crate, * crate on a goal, @ keeper, + keeper on a goal. */
export interface Level { width: number; walls: boolean[]; goals: number[] }
export interface Position { keeper: number; crates: number[] }

export function parse(rows: string[]): { level: Level; position: Position } {
  const width = rows[0].length;
  const cells = [...rows.join('')];
  const where = (signs: string) => cells.flatMap((c, i) => (signs.includes(c) ? [i] : []));
  return { level: { width, walls: cells.map((c) => c === '#'), goals: where('.*+') }, position: { keeper: where('@+')[0], crates: where('$*') } };
}

export const delta = (level: Level, direction: Direction): number =>
  ({ up: -level.width, down: level.width, left: -1, right: 1 })[direction];

export function step(level: Level, position: Position, direction: Direction): { position: Position; pushed: boolean } | null {
  const by = delta(level, direction);
  const to = position.keeper + by;
  if (level.walls[to]) return null;
  if (!position.crates.includes(to)) return { position: { ...position, keeper: to }, pushed: false };
  const beyond = to + by;
  if (level.walls[beyond] || position.crates.includes(beyond)) return null;
  return { position: { keeper: to, crates: position.crates.map((c) => (c === to ? beyond : c)) }, pushed: true };
}
export const isSolved = (level: Level, position: Position) => position.crates.every((c) => level.goals.includes(c));

const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];

/** Walks without pushing anything. Returns the shortest path, or null. */
export function route(level: Level, position: Position, target: number): Direction[] | null {
  const from = new Map<number, [number, Direction]>();
  const queue = [position.keeper];
  const seen = new Set(queue);
  for (const cell of queue) {
    if (cell === target) {
      const path: Direction[] = [];
      for (let at = target; at !== position.keeper; at = from.get(at)![0]) path.unshift(from.get(at)![1]);
      return path;
    }
    for (const direction of DIRECTIONS) {
      const next = cell + delta(level, direction);
      if (seen.has(next) || level.walls[next] || position.crates.includes(next)) continue;
      seen.add(next);
      from.set(next, [cell, direction]);
      queue.push(next);
    }
  }
  return null;
}
function reach(level: Level, position: Position): Set<number> {
  const seen = new Set([position.keeper]);
  for (const cell of seen)
    for (const direction of DIRECTIONS) {
      const next = cell + delta(level, direction);
      if (!level.walls[next] && !position.crates.includes(next)) seen.add(next);
    }
  return seen;
}

/** Smallest number of pushes that solves a level, or null when there is no solution within the limit. */
export function solve(level: Level, start: Position, limit = 200_000): number | null {
  const by = DIRECTIONS.map((d) => delta(level, d));
  // Cells from which a crate can still be brought to a goal.
  const alive = new Set(level.goals);
  for (const cell of alive) for (const d of by) if (!level.walls[cell - d] && !level.walls[cell - 2 * d] && cell - 2 * d >= 0) alive.add(cell - d);
  const seen = new Set<string>();
  let wave: Position[] = [start];
  for (let pushes = 0; wave.length; pushes++) {
    const next: Position[] = [];
    for (const position of wave) {
      const area = reach(level, position);
      const key = `${Math.min(...area)}|${[...position.crates].sort((a, b) => a - b)}`;
      if (seen.has(key)) continue;
      if (seen.size > limit) return null;
      seen.add(key);
      if (isSolved(level, position)) return pushes;
      for (const crate of position.crates)
        for (const d of by) {
          const to = crate + d;
          if (!area.has(crate - d) || !alive.has(to) || position.crates.includes(to)) continue;
          next.push({ keeper: crate, crates: position.crates.map((c) => (c === crate ? to : c)) });
        }
    }
    wave = next;
  }
  return null;
}

/** Proposes a random yard. Used to design levels: keep those that `solve` rates as long enough. */
export function invent(width: number, height: number, crates: number, random: Random): string[] | null {
  const grid = Array<string>(width * height).fill('#');
  const inside = (i: number) => i % width > 0 && i % width < width - 1 && i >= width && i < width * (height - 1);
  let at = Math.floor(height / 2) * width + Math.floor(width / 2);
  for (let n = 0; n < width * height * 1.1; n++) {
    grid[at] = ' ';
    const next = at + [-width, width, -1, 1][Math.floor(random() * 4)];
    if (inside(next)) at = next;
  }
  const open = grid.flatMap((c, i) => (c === ' ' ? [i] : []));
  if (open.length < crates * 2 + 6) return null;
  const take = () => open.splice(Math.floor(random() * open.length), 1)[0];
  const goals = Array.from({ length: crates }, take);
  const boxes = Array.from({ length: crates }, take);
  goals.forEach((g) => (grid[g] = '.'));
  boxes.forEach((b) => (grid[b] = '$'));
  grid[take()] = '@';
  return Array.from({ length: height }, (_, y) => grid.slice(y * width, (y + 1) * width).join(''));
}
