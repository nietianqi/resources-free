import type { Random, SoundName } from '@gp/game-sdk';
import { pressed, type Pad } from '../action/action.ts';

export const [W, H, CX, CY, R] = [360, 560, 180, 190, 82];
/** The least angle between two arrows. */
export const APART = 0.2;
export interface State { score: number; over: boolean; noise: SoundName[]; stage: number; left: number; angle: number; arrows: number[]; apples: number[]; fly: number; clock: number; seed: number; wait: number; fail: number; burst: number }
const turn = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
export const gap = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
function wheel(s: State, random: Random): void {
  s.stage++;
  s.left = Math.min(12, 6 + Math.floor(s.stage / 2));
  s.seed = random() * 9;
  Object.assign(s, { arrows: [], apples: [], fly: 0, wait: 0, clock: 0 });
  const put = (list: number[]) => {
    for (let k = 0; k < 60; k++) {
      const a = random() * Math.PI * 2;
      if ([...s.arrows, ...s.apples].every((b) => gap(a, b) > 0.42)) return void list.push(a);
    }
  };
  for (let i = 0; i < Math.min(4, Math.floor((s.stage - 1) / 2)); i++) put(s.arrows);
  for (let i = 0; i < 1 + Math.floor(random() * 2); i++) put(s.apples);
}
export function make(random: Random): State {
  const s = { score: 0, over: false, noise: [], stage: 0, angle: 0, fail: 0, burst: 0 } as unknown as State;
  wheel(s, random);
  return s;
}
/** Turning speed: steady at first, later it slows down, speeds up and changes direction. */
export function pace(s: State): number {
  const base = Math.min(3.1, 1.5 + s.stage * 0.13);
  const kind = s.stage < 3 ? 0 : Math.floor(s.seed) % 3;
  if (kind === 0) return base * (s.seed % 1 < 0.5 ? 1 : -1);
  if (kind === 1) return base * (0.95 + 0.65 * Math.sin(s.clock * 1.9 + s.seed));
  return base * 1.25 * Math.sin(s.clock * 1.1 + s.seed);
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.fail > 0) {
    s.fail -= dt;
    if (s.fail <= 0) s.over = true;
    return;
  }
  s.clock += dt;
  s.angle = turn(s.angle + pace(s) * dt);
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait <= 0) wheel(s, random);
    return;
  }
  if (s.fly > 0) {
    s.fly += dt / 0.13;
    if (s.fly < 1) return;
    s.fly = 0;
    // The arrow comes from below, so it sticks where the wheel points down.
    const at = turn(Math.PI / 2 - s.angle);
    if (s.arrows.some((a) => gap(a, at) < APART)) {
      s.fail = 0.8;
      s.noise.push('bad');
      return;
    }
    s.arrows.push(at);
    s.score++;
    s.noise.push('tap');
    const apple = s.apples.findIndex((a) => gap(a, at) < 0.21);
    if (apple >= 0) {
      s.apples.splice(apple, 1);
      s.score += 3;
      s.noise.push('bonus');
    }
    if (!--s.left) {
      s.score += 5;
      s.wait = 0.7;
      s.noise.push('win');
    }
    return;
  }
  if (pressed(pad)) {
    s.fly = 0.001;
    s.noise.push('move');
  }
}
