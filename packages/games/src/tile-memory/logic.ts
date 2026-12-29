import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const HEARTS = 3;
export interface State extends Base { stage: number; size: number; lit: number[]; found: number[]; missed: number[]; phase: 'show' | 'play' | 'done'; wait: number; hearts: number }
/** Side of the field and number of tiles in a stage. */
export const plan = (stage: number): [number, number] => [Math.min(7, 3 + Math.floor(stage / 3)), Math.min(20, 2 + stage)];
function draw(s: State, random: Random): void {
  const [size, count] = plan(s.stage);
  Object.assign(s, { size, lit: shuffle(Array.from({ length: size * size }, (_, i) => i), random).slice(0, count), found: [], missed: [], phase: 'show', wait: 1.9 + count * 0.06 });
}
export function make(random: Random): State {
  const s = { ...blank(), stage: 1, hearts: HEARTS } as unknown as State;
  draw(s, random);
  return s;
}
export function act(s: State, name: string): void {
  const n = Number(name.slice(1));
  if (s.phase !== 'play' || s.found.includes(n) || s.missed.includes(n)) return;
  if (s.lit.includes(n)) {
    s.found.push(n);
    s.score += s.stage;
    s.noise.push('tap');
    if (s.found.length < s.lit.length) return;
    s.stage++;
    s.noise.push('score');
  } else {
    s.missed.push(n);
    s.noise.push('bad');
    if (s.missed.length < 3) return;
    // Three wrong tiles cost a heart, and the stage comes again with new tiles.
    s.hearts--;
    s.over = !s.hearts;
  }
  s.phase = 'done';
  s.wait = 1.1;
}
export function tick(s: State, dt: number, random: Random): boolean {
  if (s.phase === 'play') return false;
  s.wait -= dt;
  if (s.wait > 0) return false;
  if (s.phase === 'show') {
    s.phase = 'play';
    s.noise.push('move');
  } else draw(s, random);
  return true;
}
