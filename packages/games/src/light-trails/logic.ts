import type { Random, SoundName } from '@gp/game-sdk';
import type { Level, Pad } from '../action/action.ts';

export const [COLS, ROWS, CELL] = [30, 36, 13];
export const [W, H, WINS] = [COLS * CELL, ROWS * CELL, 3];
/** Steps per second, and how carefully the computer looks ahead. */
export const SKILL: Record<Level, { pace: number; blind: number; deep: boolean }> = { easy: { pace: 8.5, blind: 0.22, deep: false }, medium: { pace: 10.5, blind: 0.06, deep: false }, hard: { pace: 12.5, blind: 0, deep: true } };
export const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export interface Rider { x: number; y: number; way: number; trail: number[]; dead: boolean }
export interface State { score: number; over: boolean; won?: boolean; noise: SoundName[]; level: Level; wins: [number, number]; cells: number[]; riders: [Rider, Rider]; tick: number; wait: number; ready: number; turns: number[]; anchor: [number, number] }
const id = (x: number, y: number) => y * COLS + x;
export const open = (cells: number[], x: number, y: number): boolean => x >= 0 && y >= 0 && x < COLS && y < ROWS && !cells[id(x, y)];
function round(s: State): void {
  s.cells = Array(COLS * ROWS).fill(0);
  s.riders = [{ x: 15, y: ROWS - 6, way: 0, trail: [], dead: false }, { x: 14, y: 5, way: 2, trail: [], dead: false }];
  s.riders.forEach((r, i) => {
    s.cells[id(r.x, r.y)] = i + 1;
    r.trail.push(id(r.x, r.y));
  });
  Object.assign(s, { tick: 0, wait: 0, ready: 1, turns: [] });
}
export function make(_: Random, level: Level): State {
  const s = { score: 0, over: false, noise: [], level, wins: [0, 0], anchor: [0, 0] } as unknown as State;
  round(s);
  return s;
}
/** Number of cells that can be reached from a place. */
export function room(cells: number[], x: number, y: number, most = 400): number {
  if (!open(cells, x, y)) return 0;
  const seen = new Set([id(x, y)]);
  for (const i of seen) {
    if (seen.size > most) break;
    for (const [dx, dy] of WAYS) {
      const [a, b] = [(i % COLS) + dx, Math.floor(i / COLS) + dy];
      if (open(cells, a, b)) seen.add(id(a, b));
    }
  }
  return seen.size;
}
/** Cells that are closer to a than to b. */
function share(cells: number[], a: [number, number], b: [number, number]): number {
  const far = new Map<number, number>();
  let [mine, theirs] = [0, 0];
  let [list, other] = [[id(...a)], [id(...b)]];
  while (list.length || other.length) {
    for (const [side, now] of [[1, list], [2, other]] as const) {
      const next: number[] = [];
      for (const i of now) for (const [dx, dy] of WAYS) {
        const [x, y] = [(i % COLS) + dx, Math.floor(i / COLS) + dy];
        if (!open(cells, x, y) || far.has(id(x, y))) continue;
        far.set(id(x, y), side);
        if (side === 1) mine++;
        else theirs++;
        next.push(id(x, y));
      }
      if (side === 1) list = next;
      else other = next;
    }
  }
  return mine - theirs;
}
/** The way a computer rider takes. */
export function choose(s: State, me: 0 | 1, random: Random, blind: number, deep: boolean): number {
  const [r, foe] = [s.riders[me], s.riders[1 - me]];
  let [best, out] = [-1e9, r.way];
  for (const turn of [0, 1, 3]) {
    const way = (r.way + turn) % 4;
    const [x, y] = [r.x + WAYS[way][0], r.y + WAYS[way][1]];
    if (!open(s.cells, x, y)) continue;
    let value = (deep ? share(s.cells, [x, y], [foe.x, foe.y]) * 1.5 : 0) + room(s.cells, x, y, 260);
    // Next to a wall no space is wasted.
    const sides = WAYS.filter(([dx, dy]) => !open(s.cells, x + dx, y + dy)).length;
    value += sides * 1.5 + (turn ? 0 : 4) + random() * 2;
    if (Math.abs(x - foe.x) + Math.abs(y - foe.y) === 1) value -= 25;
    if (random() < blind) value = random() * 200;
    if (value > best) [best, out] = [value, way];
  }
  return out;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  const mine = s.riders[0];
  const turn = (way: number) => {
    const last = s.turns.at(-1) ?? mine.way;
    if (s.turns.length < 2 && (way + last) % 2) s.turns.push(way);
  };
  for (const k of pad.keys) {
    const way = [['ArrowUp', 'KeyW'], ['ArrowRight', 'KeyD'], ['ArrowDown', 'KeyS'], ['ArrowLeft', 'KeyA']].findIndex((v) => v.includes(k));
    if (way >= 0) turn(way);
  }
  if (pad.tap) s.anchor = [pad.x, pad.y];
  if (pad.held) {
    const [dx, dy] = [pad.x - s.anchor[0], pad.y - s.anchor[1]];
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) {
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      s.anchor = [pad.x, pad.y];
    }
  }
  if (s.ready > 0) {
    s.ready -= dt;
    return;
  }
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return;
    if (Math.max(...s.wins) >= WINS) Object.assign(s, { over: true, won: s.wins[0] > s.wins[1] });
    else round(s);
    return;
  }
  const { pace, blind, deep } = SKILL[s.level];
  s.tick += dt * pace;
  if (s.tick < 1) return;
  s.tick--;
  const next = s.turns.shift();
  if (next !== undefined) {
    mine.way = next;
    s.noise.push('move');
  }
  s.riders[1].way = choose(s, 1, random, blind, deep);
  const to = s.riders.map((r) => [r.x + WAYS[r.way][0], r.y + WAYS[r.way][1]]);
  const same = to[0][0] === to[1][0] && to[0][1] === to[1][1];
  s.riders.forEach((r, i) => {
    const [x, y] = to[i];
    if (same || !open(s.cells, x, y)) r.dead = true;
    else [r.x, r.y] = [x, y];
  });
  s.riders.forEach((r, i) => {
    if (r.dead) return;
    s.cells[id(r.x, r.y)] = i + 1;
    r.trail.push(id(r.x, r.y));
  });
  if (!s.riders.some((r) => r.dead)) return;
  s.wait = 1.1;
  const [a, b] = s.riders.map((r) => r.dead);
  if (a !== b) s.wins[a ? 1 : 0]++;
  s.noise.push(a ? 'bad' : 'bonus');
}
