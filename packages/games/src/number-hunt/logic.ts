import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export interface State extends Base { size: number; list: number[]; next: number; wrong: number; slips: number }
export function make(random: Random, level: Level): State {
  const size = level === 'easy' ? 4 : level === 'medium' ? 5 : 6;
  return { ...blank(), size, list: shuffle(Array.from({ length: size * size }, (_, i) => i + 1), random), next: 1, wrong: -1, slips: 0 };
}
export function act(s: State, name: string): void {
  const n = Number(name.slice(1));
  if (s.list[n] !== s.next) {
    s.wrong = n;
    s.slips++;
    return void s.noise.push('bad');
  }
  s.wrong = -1;
  s.noise.push('tap');
  if (++s.next > s.list.length) s.over = s.won = true;
}
