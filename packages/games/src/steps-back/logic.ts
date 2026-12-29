import type { Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export const HEARTS = 4;
export const BACK: Record<Level, number> = { easy: 1, medium: 2, hard: 3 };
/** The list keeps all fields shown so far. The last one is on the screen. */
export interface State extends Base { back: number; list: number[]; wait: number; on: boolean; pressed: boolean; hearts: number; last: '' | 'good' | 'bad'; missed: boolean }
export const make = (_: Random, level: Level): State => ({ ...blank(), back: BACK[level], list: [], wait: 0.8, on: false, pressed: false, hearts: HEARTS, last: '', missed: false });
export const same = (s: State): boolean => s.list.length > s.back && s.list.at(-1) === s.list.at(-1 - s.back);
/** Seconds from one field to the next. */
export const pace = (s: State): number => Math.max(1.35, 2.3 - s.list.length * 0.012);
function slip(s: State): void {
  s.hearts--;
  s.last = 'bad';
  s.noise.push('bad');
  s.over = s.hearts <= 0;
}
export function act(s: State, name: string): void {
  if (name !== 'same' || s.pressed || s.list.length <= s.back) return;
  s.pressed = true;
  if (!same(s)) return slip(s);
  s.score++;
  s.last = 'good';
  s.noise.push('score');
}
export function tick(s: State, dt: number, random: Random): boolean {
  s.wait -= dt;
  if (s.on && s.wait < pace(s) - 0.75) {
    s.on = false;
    return true;
  }
  if (s.wait > 0) return false;
  s.missed = same(s) && !s.pressed;
  if (s.missed) {
    slip(s);
    if (s.over) return true;
  } else if (!s.pressed) s.last = '';
  // About one in three is a match, and at most a few times in a row.
  const old = s.list.at(-s.back);
  let next = Math.floor(random() * 9);
  if (old !== undefined && s.list.length >= s.back && random() < 0.27) next = old;
  s.list.push(next);
  Object.assign(s, { on: true, pressed: false, wait: pace(s) });
  s.noise.push('tap');
  return true;
}
