import type { Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export const SECONDS = 60;
export interface State extends Base { level: Level; left: number; text: string; value: number; shown: number; run: number; right: number; asked: number; last: '' | 'good' | 'bad' }
const between = (random: Random, a: number, b: number) => a + Math.floor(random() * (b - a + 1));
export function question(level: Level, random: Random): { text: string; value: number } {
  const kind = Math.floor(random() * (level === 'easy' ? 2 : 4));
  const top = level === 'easy' ? 20 : level === 'medium' ? 60 : 200;
  if (kind === 0) {
    const [a, b] = [between(random, 2, top), between(random, 2, top)];
    return { text: `${a} + ${b}`, value: a + b };
  }
  if (kind === 1) {
    const [a, b] = [between(random, 2, top), between(random, 1, top)].sort((x, y) => y - x);
    return { text: `${a} − ${b}`, value: a - b };
  }
  const [a, b] = level === 'medium' ? [between(random, 2, 9), between(random, 2, 9)] : [between(random, 6, 25), between(random, 3, 12)];
  return kind === 2 ? { text: `${a} × ${b}`, value: a * b } : { text: `${a * b} ÷ ${b}`, value: a };
}
function ask(s: State, random: Random): void {
  const { text, value } = question(s.level, random);
  let shown = value;
  // Wrong results are close to the right one: a slip of one, two or ten.
  if (random() < 0.5) while (shown === value || shown < 0) shown = value + [1, -1, 2, -2, 10, -10][Math.floor(random() * 6)];
  Object.assign(s, { text, value, shown });
}
export function make(random: Random, level: Level): State {
  const s = { ...blank(), level, left: SECONDS, run: 0, right: 0, asked: 0, last: '' } as unknown as State;
  ask(s, random);
  return s;
}
export const factor = (s: State): number => Math.min(4, 1 + Math.floor(s.run / 5));
export function act(s: State, name: string, random: Random): void {
  if (name !== 'yes' && name !== 'no') return;
  s.asked++;
  if ((s.shown === s.value) === (name === 'yes')) {
    s.score += 10 * factor(s);
    s.run++;
    s.right++;
    s.last = 'good';
    s.noise.push('score');
  } else {
    s.run = 0;
    s.left = Math.max(0.1, s.left - 3);
    s.last = 'bad';
    s.noise.push('bad');
  }
  ask(s, random);
}
export function tick(s: State, dt: number): boolean {
  const before = Math.ceil(s.left * 4);
  s.left = Math.max(0, s.left - dt);
  s.over = !s.left;
  return s.over || Math.ceil(s.left * 4) !== before;
}
