import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const SECONDS = 45;
export interface State extends Base { left: number; word: number; ink: number; order: number[]; byWord: boolean; run: number; right: number; asked: number; last: '' | 'good' | 'bad' }
function ask(s: State, random: Random): void {
  const [old, was] = [s.word, s.ink];
  do {
    s.word = Math.floor(random() * 6);
    s.ink = random() < 0.2 ? s.word : Math.floor(random() * 6);
  } while (s.word === old && s.ink === was);
  // Later the question changes too: the colour of the letters or the word itself.
  s.byWord = s.right >= 10 && random() < 0.35;
  const other = shuffle([0, 1, 2, 3, 4, 5].filter((c) => c !== s.word && c !== s.ink), random);
  const four = s.word === s.ink ? [s.word, ...other.slice(0, 3)] : [s.word, s.ink, ...other.slice(0, 2)];
  s.order = shuffle(four, random);
}
export function make(random: Random): State {
  const s = { ...blank(), left: SECONDS, word: -1, ink: -1, run: 0, right: 0, asked: 0, last: '' } as unknown as State;
  ask(s, random);
  return s;
}
export const answer = (s: State): number => (s.byWord ? s.word : s.ink);
export function act(s: State, name: string, random: Random): void {
  const n = Number(name.slice(1));
  if (s.order[n] === undefined) return;
  s.asked++;
  if (s.order[n] === answer(s)) {
    s.run++;
    s.right++;
    s.score += 10 + Math.min(10, s.run - 1);
    s.last = 'good';
    s.noise.push('score');
  } else {
    s.run = 0;
    s.score = Math.max(0, s.score - 10);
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
