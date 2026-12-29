import type { Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const HEARTS = 3;
export interface State extends Base { digits: string; typed: string; phase: 'show' | 'type' | 'seen'; wait: number; time: number; hearts: number; length: number; good: boolean }
function draw(s: State, random: Random): void {
  let digits = '';
  while (digits.length < s.length) {
    const d = String(Math.floor(random() * 10));
    if (d !== digits.at(-1) && !(d === '0' && !digits)) digits += d;
  }
  const time = 0.9 + s.length * 0.55;
  Object.assign(s, { digits, typed: '', phase: 'show', wait: time, time });
}
export function make(random: Random): State {
  const s = { ...blank(), hearts: HEARTS, length: 3, good: false } as unknown as State;
  draw(s, random);
  return s;
}
export function act(s: State, name: string, random: Random): void {
  if (name === 'next' && s.phase === 'seen') {
    s.noise.push('move');
    return draw(s, random);
  }
  if (s.phase !== 'type') return;
  if (name === 'back') s.typed = s.typed.slice(0, -1);
  else if (name[0] === 'n') s.typed += name[1];
  s.noise.push('tap');
  if (s.typed.length < s.digits.length) return;
  s.good = s.typed === s.digits;
  s.phase = 'seen';
  if (s.good) {
    s.score = s.length++;
    s.noise.push('score');
  } else {
    s.hearts--;
    s.over = !s.hearts;
    s.noise.push('bad');
  }
}
export function tick(s: State, dt: number): boolean {
  if (s.phase !== 'show') return false;
  const before = Math.ceil(s.wait * 8);
  s.wait -= dt;
  if (s.wait <= 0) s.phase = 'type';
  return Math.ceil(s.wait * 8) !== before;
}
