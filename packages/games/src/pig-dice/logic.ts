import type { Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export const GOAL = 100;
export interface State extends Base { level: Level; points: [number, number]; turn: 0 | 1; pot: number; die: number; wait: number; lost: boolean }
export const make = (random: Random, level: Level): State => ({ ...blank(), level, points: [0, 0], turn: random() < 0.5 ? 0 : 1, pot: 0, die: 0, wait: 1.2, lost: false });
/** How much the computer wants to collect before it stops. */
export function enough(s: State): number {
  const [me, other] = [s.points[1], s.points[0]];
  if (s.level === 'easy') return Math.min(GOAL - me, 11);
  if (s.level === 'medium') return Math.min(GOAL - me, 20);
  // Close to the end it races for the goal, before that it follows the gap.
  return me >= 71 || other >= 71 ? GOAL - me : Math.min(GOAL - me, 21 + Math.round((other - me) / 8));
}
function pass(s: State): void {
  s.turn = s.turn ? 0 : 1;
  s.pot = 0;
  s.wait = 1.1;
}
function roll(s: State, random: Random): void {
  s.die = 1 + Math.floor(random() * 6);
  s.lost = s.die === 1;
  if (s.lost) {
    s.noise.push('bad');
    pass(s);
  } else {
    s.pot += s.die;
    s.noise.push('move');
  }
}
function hold(s: State): void {
  s.points[s.turn] += s.pot;
  s.noise.push('score');
  if (s.points[s.turn] >= GOAL) {
    s.over = true;
    s.won = s.turn === 0;
    s.pot = 0;
  } else pass(s);
}
export function act(s: State, name: string, random: Random): void {
  if (s.turn) return;
  if (name === 'roll') roll(s, random);
  else if (name === 'hold' && s.pot) {
    s.lost = false;
    hold(s);
  } else s.noise.push('bad');
}
export function tick(s: State, dt: number, random: Random): boolean {
  if (!s.turn) return false;
  s.wait -= dt;
  if (s.wait > 0) return false;
  s.wait = 0.75;
  if (s.pot >= enough(s)) hold(s);
  else roll(s, random);
  return true;
}
