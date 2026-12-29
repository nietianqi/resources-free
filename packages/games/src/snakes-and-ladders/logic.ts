import type { Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

/** From, to: up is a ladder, down a snake. */
export const JUMPS: Record<number, number> = { 3: 22, 8: 30, 28: 74, 21: 42, 51: 67, 71: 92, 80: 99, 17: 4, 47: 19, 54: 34, 62: 24, 64: 36, 87: 56, 93: 73, 95: 75, 98: 79 };
export interface State extends Base { level: Level; at: [number, number]; turn: 0 | 1; dice: number[]; wait: number; from: number; slide: boolean; end: number }
export const make = (random: Random, level: Level): State => ({ ...blank(), level, at: [0, 0], turn: random() < 0.5 ? 0 : 1, dice: [], wait: 1, from: 0, slide: false, end: 0 });
/** Where a step ends before snakes and ladders. Without the exact number the piece stays. */
export const land = (at: number, n: number): number => (at + n > 100 ? at : at + n);
export const goal = (at: number): number => JUMPS[at] ?? at;
/** How many turns are still needed on average, with the better of two dice each time. */
const TURNS = (() => {
  const v = Array(101).fill(30);
  v[100] = 0;
  for (let round = 0; round < 200; round++) for (let at = 99; at >= 0; at--) {
    const after = [1, 2, 3, 4, 5, 6].map((n) => v[goal(land(at, n))]);
    let sum = 0;
    for (const a of after) for (const b of after) sum += Math.min(a, b);
    v[at] = 1 + sum / 36;
  }
  return v as number[];
})();
export function choice(s: State, random: Random): number {
  const at = s.at[1];
  const score = (n: number) => (s.level === 'easy' ? random() : s.level === 'medium' ? goal(land(at, n)) : -TURNS[goal(land(at, n))]);
  return score(s.dice[0]) >= score(s.dice[1]) ? 0 : 1;
}
const roll = (s: State, random: Random): void => {
  s.dice = [0, 0].map(() => 1 + Math.floor(random() * 6));
  s.noise.push('move');
};
function go(s: State, i: number): void {
  const n = s.dice[i];
  s.at[s.turn] = land(s.at[s.turn], n);
  s.dice = [];
  s.slide = true;
  s.wait = 0.65;
  s.noise.push('tap');
}
export function act(s: State, name: string, random: Random): void {
  if (s.turn || s.slide) return;
  if (name === 'roll' && !s.dice.length) roll(s, random);
  else if (name[0] === 'd' && s.dice[Number(name[1])]) go(s, Number(name[1]));
  else s.noise.push('bad');
}
export function tick(s: State, dt: number, random: Random): boolean {
  if (!s.slide && !s.turn) return false;
  s.wait -= dt;
  if (s.wait > 0) return false;
  if (s.slide) {
    const to = goal(s.at[s.turn]);
    if (to !== s.at[s.turn]) s.noise.push(to > s.at[s.turn] ? 'score' : 'bad');
    s.at[s.turn] = to;
    s.slide = false;
    if (to === 100) {
      s.over = true;
      s.won = !s.turn;
    } else {
      s.turn = s.turn ? 0 : 1;
      s.wait = 0.8;
    }
  } else if (!s.dice.length) {
    roll(s, random);
    s.wait = 0.9;
  } else go(s, choice(s, random));
  return true;
}
