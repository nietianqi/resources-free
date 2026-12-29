import type { Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

/** -1 waits in the yard, 0–50 runs around the board, 51–55 is the own lane, 56 is home. */
export const HOME = 56;
/** Fields on the way around where a piece starts, and the safe fields. */
export const START = [0, 26];
export const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
export interface State extends Base { level: Level; at: [number[], number[]]; turn: 0 | 1; die: number; wait: number; sixes: number; hit: boolean }
export const make = (random: Random, level: Level): State => ({ ...blank(), level, at: [[-1, -1, -1, -1], [-1, -1, -1, -1]], turn: random() < 0.5 ? 0 : 1, die: 0, wait: 1, sixes: 0, hit: false });
export const field = (side: number, at: number): number => (at < 0 || at > 50 ? -1 : (at + START[side]) % 52);
export const target = (at: number, n: number): number => (at < 0 ? (n === 6 ? 0 : -2) : at + n > HOME ? -2 : at + n);
/** Two pieces of one side block a field that is not safe. */
export function moves(s: State, side = s.turn, n = s.die): number[] {
  const other = side ? 0 : 1;
  return [0, 1, 2, 3].filter((i) => {
    const to = target(s.at[side][i], n);
    if (to === -2) return false;
    const f = field(side, to);
    return f < 0 || SAFE.includes(f) || s.at[other].filter((a) => field(other, a) === f).length < 2;
  });
}
const danger = (s: State, side: 0 | 1, at: number): number => {
  const f = field(side, at);
  if (f < 0 || SAFE.includes(f)) return 0;
  const other = side ? 0 : 1;
  return s.at[other].filter((a) => a >= 0 && [1, 2, 3, 4, 5, 6].some((n) => field(other, a + n) === f)).length + (s.at[other].includes(-1) && f === START[other] ? 1 : 0);
};
export function choice(s: State, random: Random): number {
  const list = moves(s);
  const [side, other] = [s.turn, s.turn ? 0 : 1];
  const value = (i: number): number => {
    const at = s.at[side][i];
    const to = target(at, s.die);
    const f = field(side, to);
    const hits = f >= 0 && !SAFE.includes(f) ? s.at[other].filter((a) => field(other, a) === f) : [];
    if (s.level === 'easy') return random() * 20 + (hits.length ? 6 : 0);
    let v = hits.reduce((sum, a) => sum + 30 + a, 0) + (to === HOME ? 26 : 0) + (at < 0 ? 24 : 0) + to * 0.15;
    if (s.level === 'hard') v += (danger(s, side, at) * (14 + at * 0.5)) - danger(s, side, to) * (14 + to * 0.5) + (to > 50 && at <= 50 ? 12 : 0) + (f >= 0 && SAFE.includes(f) ? 5 : 0);
    return v;
  };
  return list.reduce((a, b) => (value(b) > value(a) ? b : a));
}
function next(s: State, again: boolean): void {
  if (!again) {
    s.turn = s.turn ? 0 : 1;
    s.sixes = 0;
  }
  s.die = 0;
  s.wait = 0.55;
}
function roll(s: State, random: Random): void {
  s.die = 1 + Math.floor(random() * 6);
  s.hit = false;
  s.sixes = s.die === 6 ? s.sixes + 1 : 0;
  s.noise.push('move');
  s.wait = 0.75;
}
function go(s: State, i: number): void {
  const [side, other] = [s.turn, s.turn ? 0 : 1];
  const to = target(s.at[side][i], s.die);
  s.at[side][i] = to;
  const f = field(side, to);
  s.noise.push('tap');
  if (f >= 0 && !SAFE.includes(f)) s.at[other].forEach((a, k) => {
    if (field(other, a) !== f) return;
    s.at[other][k] = -1;
    s.hit = true;
    s.noise.push('hit');
  });
  if (to === HOME) s.noise.push('score');
  if (s.at[side].every((a) => a === HOME)) {
    s.over = true;
    s.won = !side;
    return;
  }
  next(s, s.die === 6 && s.sixes < 3);
}
export const stuck = (s: State): boolean => !!s.die && !moves(s).length;
export function act(s: State, name: string, random: Random): void {
  if (s.turn) return;
  if (name === 'roll' && !s.die) roll(s, random);
  else if (name[0] === 'p' && s.die && moves(s).includes(Number(name[1]))) go(s, Number(name[1]));
  else s.noise.push('bad');
}
export function tick(s: State, dt: number, random: Random): boolean {
  if (!s.turn && !stuck(s)) return false;
  s.wait -= dt;
  if (s.wait > 0) return false;
  if (!s.die) roll(s, random);
  else if (stuck(s)) next(s, s.die === 6 && s.sixes < 3);
  else go(s, choice(s, random));
  return true;
}
