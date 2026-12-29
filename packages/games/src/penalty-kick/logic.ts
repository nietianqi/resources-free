import type { Random, SoundName } from '@gp/game-sdk';
import { pressed, type Pad } from '../action/action.ts';

export const [W, H] = [400, 520];
/** The goal: left post, right post, bar and ground. */
export const GOAL = { left: 60, right: 340, top: 95, ground: 235 };
export const [SPOT, KEEPER] = [440, 44];
export type Phase = 'side' | 'height' | 'fly' | 'done';
export interface State { score: number; over: boolean; noise: SoundName[]; lives: number; goals: number; phase: Phase; clock: number; side: number; height: number; t: number; dive: [number, number]; result: '' | 'goal' | 'corner' | 'save' | 'miss'; }
export const lift = (goals: number): number => Math.min(2.3, 1 + goals * 0.055);
/** Both markers run to and fro. Side is -1 to 1 between a little outside the posts, height 0 to 1, where 0.86 is the bar. */
export const sideAt = (clock: number): number => Math.sin(clock * 2.1);
export const heightAt = (clock: number): number => 0.5 - 0.5 * Math.cos(clock * 2.6);
export const target = (side: number, height: number): [number, number] => [W / 2 + side * 168, GOAL.ground - 12 - height * 148];
export const make = (): State => ({ score: 0, over: false, noise: [], lives: 3, goals: 0, phase: 'side', clock: 0, side: 0, height: 0, t: 0, dive: [W / 2, 190], result: '' });
/** What happens to a ball that arrives at a place, with the keeper's hands at another. */
export function judge([x, y]: [number, number], [kx, ky]: [number, number]): State['result'] {
  if (x < GOAL.left + 6 || x > GOAL.right - 6 || y < GOAL.top + 6) return 'miss';
  if (Math.hypot((x - kx) * 0.9, y - ky) < KEEPER) return 'save';
  return y < GOAL.top + 50 && (x < GOAL.left + 62 || x > GOAL.right - 62) ? 'corner' : 'goal';
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  s.clock += dt * (s.phase === 'side' || s.phase === 'height' ? lift(s.goals) : 1);
  const go = pressed(pad);
  if (s.phase === 'side') {
    s.side = sideAt(s.clock);
    if (go) Object.assign(s, { phase: 'height', clock: 0 }), s.noise.push('move');
  } else if (s.phase === 'height') {
    s.height = heightAt(s.clock);
    if (!go) return;
    const [x, y] = target(s.side, s.height);
    // The keeper reads more shots the longer the game lasts, but his reach stays the same.
    const reads = random() < Math.min(0.72, 0.3 + s.goals * 0.022);
    const kx = reads ? W / 2 + Math.max(-92, Math.min(92, (x - W / 2) * (0.75 + random() * 0.35))) : W / 2 + (random() < 0.5 ? -1 : 1) * random() * 92;
    const ky = reads ? Math.max(140, y + (random() - 0.5) * 30) : 145 + random() * 60;
    Object.assign(s, { phase: 'fly', t: 0, dive: [kx, ky], result: '' });
    s.noise.push('hit');
  } else if (s.phase === 'fly') {
    s.t += dt / 0.55;
    if (s.t < 1) return;
    s.t = 1;
    s.result = judge(target(s.side, s.height), s.dive);
    Object.assign(s, { phase: 'done', clock: 0 });
    if (s.result === 'goal' || s.result === 'corner') {
      s.goals++;
      s.score += s.result === 'corner' ? 2 : 1;
      s.noise.push(s.result === 'corner' ? 'bonus' : 'score');
    } else {
      s.lives--;
      s.noise.push('bad');
    }
  } else if (s.clock > 1.05) {
    if (!s.lives) s.over = true;
    else Object.assign(s, { phase: 'side', clock: random() * 3, t: 0, dive: [W / 2, 190], result: '' });
  }
}
