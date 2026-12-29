import type { Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const [HEARTS, SECONDS] = [3, 15];
export interface State extends Base { size: number; odd: number; hue: number; sat: number; light: number; gap: number; way: number; left: number; hearts: number; wrong: number }
export const difference = (score: number): number => Math.max(2.2, 24 / (1 + score * 0.17));
function draw(s: State, random: Random): void {
  s.size = Math.min(7, 2 + Math.floor((s.score + 1) / 2.5));
  Object.assign(s, { odd: Math.floor(random() * s.size * s.size), hue: Math.floor(random() * 360), sat: 45 + Math.floor(random() * 35), light: 42 + Math.floor(random() * 18), gap: difference(s.score), way: random() < 0.5 ? -1 : 1, left: SECONDS, wrong: -1 });
}
export function make(random: Random): State {
  const s = { ...blank(), hearts: HEARTS } as unknown as State;
  draw(s, random);
  return s;
}
export function act(s: State, name: string, random: Random): void {
  const n = Number(name.slice(1));
  if (n === s.odd) {
    s.score++;
    s.noise.push('score');
    return draw(s, random);
  }
  s.wrong = n;
  slip(s);
}
function slip(s: State): void {
  s.hearts--;
  s.left = SECONDS;
  s.over = s.hearts <= 0;
  s.noise.push('bad');
}
export function tick(s: State, dt: number): boolean {
  const before = Math.ceil(s.left * 4);
  s.left -= dt;
  if (s.left <= 0) slip(s);
  return Math.ceil(s.left * 4) !== before;
}
