import type { Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export const GOAL = 5000;
export interface State extends Base { level: Level; points: [number, number]; turn: 0 | 1; pot: number; dice: number[]; pick: number[]; used: number; wait: number; lost: boolean; step: 0 | 1 }
export const make = (random: Random, level: Level): State => ({ ...blank(), level, points: [0, 0], turn: random() < 0.5 ? 0 : 1, pot: 0, dice: [], pick: [], used: 0, wait: 1.2, lost: false, step: 0 });
/** Points of dice that are put aside together. Zero when one of them does not count. */
export function worth(dice: number[]): number {
  const count = [1, 2, 3, 4, 5, 6].map((n) => dice.filter((d) => d === n).length);
  if (dice.length === 6 && count.every((c) => c === 1)) return 1500;
  if (dice.length === 6 && count.filter((c) => c === 2).length === 3) return 1500;
  let sum = 0;
  for (let i = 0; i < 6; i++) {
    const [c, n] = [count[i], i + 1];
    if (c >= 3) sum += (n === 1 ? 1000 : n * 100) * 2 ** (c - 3);
    else if (n === 1) sum += c * 100;
    else if (n === 5) sum += c * 50;
    else if (c) return 0;
  }
  return sum;
}
const subsets = (n: number): number[][] => Array.from({ length: 2 ** n - 1 }, (_, m) => Array.from({ length: n }, (__, i) => i).filter((i) => (m + 1) & (1 << i)));
export const options = (dice: number[]): { pick: number[]; value: number }[] => subsets(dice.length).map((pick) => ({ pick, value: worth(pick.map((i) => dice[i])) })).filter((o) => o.value);
export const value = (s: State): number => (s.pick.length ? worth(s.pick.map((i) => s.dice[i])) : 0);
function pass(s: State): void {
  Object.assign(s, { turn: s.turn ? 0 : 1, pot: 0, used: 0, wait: 1.4, step: 0, pick: [] });
  if (!s.lost) s.dice = [];
}
function roll(s: State, random: Random): void {
  s.lost = false;
  s.dice = Array.from({ length: 6 - s.used }, () => 1 + Math.floor(random() * 6));
  s.pick = [];
  s.noise.push('move');
  if (options(s.dice).length) return;
  s.lost = true;
  s.noise.push('bad');
  pass(s);
}
function aside(s: State): void {
  s.pot += value(s);
  s.used = (s.used + s.pick.length) % 6;
  s.pick = [];
}
function bank(s: State): void {
  s.points[s.turn] += s.pot;
  s.noise.push('score');
  if (s.points[s.turn] < GOAL) return pass(s);
  s.over = true;
  s.won = !s.turn;
}
export function act(s: State, name: string, random: Random): void {
  if (s.turn) return;
  const n = Number(name.slice(1));
  const fresh = !s.dice.length || s.lost;
  if (name === 'roll' && (fresh || value(s))) {
    if (!fresh) aside(s);
    roll(s, random);
  } else if (name === 'bank' && !fresh && value(s)) {
    aside(s);
    bank(s);
  } else if (name[0] === 'd' && !fresh && n < s.dice.length) {
    s.pick = s.pick.includes(n) ? s.pick.filter((i) => i !== n) : [...s.pick, n];
    s.noise.push('tap');
  } else s.noise.push('bad');
}
/** Which dice the computer keeps, and whether it then stops. */
export function plan(s: State): { pick: number[]; stop: boolean } {
  const list = options(s.dice);
  const left = (o: { pick: number[] }) => (6 - s.used - o.pick.length) || 6;
  const best = s.level === 'easy'
    ? list.reduce((a, b) => (b.value > a.value ? b : a))
    // Dice kept in the hand are worth something too.
    : list.reduce((a, b) => (b.value + left(b) * 45 > a.value + left(a) * 45 ? b : a));
  const pot = s.pot + best.value;
  const hand = left(best);
  if (s.points[1] + pot >= GOAL) return { pick: best.pick, stop: true };
  const limit = s.level === 'easy' ? 250 : s.level === 'medium' ? 350 : [0, 250, 300, 400, 900, 2000, 1e9][hand];
  const race = s.level === 'hard' && s.points[0] >= GOAL - 600 ? 1.6 : 1;
  return { pick: best.pick, stop: pot >= limit * race && hand !== 6 };
}
export function tick(s: State, dt: number, random: Random): boolean {
  if (!s.turn) return false;
  s.wait -= dt;
  if (s.wait > 0) return false;
  s.wait = 0.9;
  if (s.step === 0) {
    roll(s, random);
    if (s.turn) s.step = 1;
  } else {
    const { pick, stop } = plan(s);
    if (!s.pick.length) {
      s.pick = pick;
      s.noise.push('tap');
      return true;
    }
    aside(s);
    if (stop) bank(s);
    else {
      s.step = 0;
      s.wait = 0.2;
    }
  }
  return true;
}
