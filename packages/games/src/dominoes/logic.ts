import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export const GOAL = 60;
export type Tile = [number, number];
/** The chain keeps the place of its first tile, so old tiles stay where they are when the left side grows. */
export interface State extends Base { level: Level; points: [number, number]; hands: [Tile[], Tile[]]; stock: Tile[]; chain: Tile[]; first: number; turn: 0 | 1; wait: number; held: number; passed: number; lacks: number[]; phase: 'play' | 'end'; gain: number }
export const pips = (hand: Tile[]): number => hand.reduce((sum, [a, b]) => sum + a + b, 0);
function deal(s: State, random: Random): void {
  const all = shuffle(Array.from({ length: 7 }, (_, a) => Array.from({ length: 7 - a }, (__, b) => [a, a + b] as Tile)).flat(), random);
  Object.assign(s, { hands: [all.slice(0, 7), all.slice(7, 14)], stock: all.slice(14), chain: [], first: 0, held: -1, passed: 0, lacks: [], phase: 'play', gain: 0, wait: 1 });
  // The highest double begins, or the heaviest tile.
  const rank = (hand: Tile[]) => Math.max(...hand.map(([a, b]) => (a === b ? 100 + a : a + b)));
  s.turn = rank(s.hands[0]) >= rank(s.hands[1]) ? 0 : 1;
}
export function make(random: Random, level: Level): State {
  const s = { ...blank(), level, points: [0, 0] } as unknown as State;
  deal(s, random);
  return s;
}
export const ends = (s: State): [number, number] | null => (s.chain.length ? [s.chain[0][0], s.chain.at(-1)![1]] : null);
/** The ends where a tile fits: 0 left, 1 right. */
export function fits(s: State, tile: Tile): number[] {
  const e = ends(s);
  if (!e) return [1];
  const out = [0, 1].filter((i) => tile.includes(e[i]));
  return out.length === 2 && e[0] === e[1] ? [1] : out;
}
export const can = (s: State, side = s.turn): boolean => s.hands[side].some((t) => fits(s, t).length);
function put(s: State, index: number, end: number): void {
  const [tile] = s.hands[s.turn].splice(index, 1);
  const e = ends(s);
  if (!e) s.chain = [tile];
  else if (end) s.chain.push(tile[0] === e[1] ? tile : [tile[1], tile[0]]);
  else {
    s.chain.unshift(tile[1] === e[0] ? tile : [tile[1], tile[0]]);
    s.first++;
  }
  s.held = -1;
  s.passed = 0;
  s.noise.push('tap');
  if (!s.hands[s.turn].length) return close(s, s.turn);
  next(s);
}
function next(s: State): void {
  s.turn = s.turn ? 0 : 1;
  s.wait = 0.9;
}
function pass(s: State): void {
  if (!s.turn) for (const n of ends(s) ?? []) if (!s.lacks.includes(n)) s.lacks.push(n);
  if (++s.passed < 2) return next(s);
  const [a, b] = s.hands.map(pips);
  close(s, a === b ? null : a < b ? 0 : 1);
}
function close(s: State, side: 0 | 1 | null): void {
  s.phase = 'end';
  s.gain = side === null ? 0 : side ? -pips(s.hands[0]) + (s.passed ? pips(s.hands[1]) : 0) : pips(s.hands[1]) - (s.passed ? pips(s.hands[0]) : 0);
  if (side !== null) s.points[side] += Math.abs(s.gain);
  s.noise.push(side === 0 ? 'score' : 'bad');
  if (Math.max(...s.points) < GOAL) return;
  s.over = true;
  s.won = s.points[0] > s.points[1];
}
export function act(s: State, name: string, random: Random): void {
  const n = Number(name.slice(1));
  if (s.phase === 'end') {
    if (name === 'next') {
      deal(s, random);
      s.noise.push('move');
    }
    return;
  }
  if (s.turn) return;
  if (name === 'draw' && !can(s)) {
    if (s.stock.length) {
      s.hands[0].push(s.stock.pop()!);
      s.noise.push('move');
    } else pass(s);
  } else if (name[0] === 'h' && s.hands[0][n]) {
    const list = fits(s, s.hands[0][n]);
    if (!list.length) return void s.noise.push('bad');
    if (list.length === 1) return put(s, n, list[0]);
    s.held = s.held === n ? -1 : n;
    s.noise.push('tap');
  } else if (name[0] === 'e' && s.held >= 0) put(s, s.held, n);
  else s.noise.push('bad');
}
export function choice(s: State, random: Random): [number, number] {
  const list = s.hands[1].flatMap((t, i) => fits(s, t).map((end) => ({ t, i, end })));
  const e = ends(s);
  const value = ({ t, i, end }: (typeof list)[0]): number => {
    if (s.level === 'easy') return random();
    let v = t[0] + t[1] + (t[0] === t[1] ? 3 : 0);
    if (s.level === 'hard') {
      const open = !e ? t : [end ? e[0] : t[0] === e[0] ? t[1] : t[0], end ? (t[0] === e[1] ? t[1] : t[0]) : e[1]];
      // Ends the computer can serve itself, and numbers the player did not have.
      const rest = s.hands[1].filter((_, k) => k !== i);
      v += open.reduce((sum, n) => sum + (rest.some((r) => r.includes(n)) ? 4 : 0) + (s.lacks.includes(n) ? 7 : 0), 0);
    }
    return v;
  };
  const best = list.reduce((a, b) => (value(b) > value(a) ? b : a));
  return [best.i, best.end];
}
export function tick(s: State, dt: number, random: Random): boolean {
  if (!s.turn || s.phase === 'end') return false;
  s.wait -= dt;
  if (s.wait > 0) return false;
  s.wait = 0.7;
  if (can(s)) put(s, ...choice(s, random));
  else if (s.stock.length) {
    s.hands[1].push(s.stock.pop()!);
    s.noise.push('move');
  } else pass(s);
  return true;
}
