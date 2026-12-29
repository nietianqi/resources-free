import type { Random, SoundName } from '@gp/game-sdk';
import { pressed, type Pad } from '../action/action.ts';

export const [W, H] = [360, 580];
/** One tile of the path. The path only grows in the two directions u and v. */
export interface Tile { u: number; v: number; gem: boolean; gone: number }
export interface State { score: number; over: boolean; noise: SoundName[]; tiles: Tile[]; u: number; v: number; way: 0 | 1; run: boolean; fall: number; steps: number; cu: number; cv: number; bonus: number }
export const pace = (steps: number): number => Math.min(6.6, 3 + steps * 0.0115);
function grow(s: State, random: Random): void {
  const last = s.tiles.at(-1)!;
  // The path stays near the middle: far to one side only the other direction is allowed.
  const side = last.u - last.v;
  const right = side > 3 ? false : side < -3 ? true : random() < 0.5;
  s.tiles.push({ u: last.u + Number(right), v: last.v + Number(!right), gem: random() < 0.2, gone: 0 });
}
export function make(random: Random): State {
  const s: State = { score: 0, over: false, noise: [], tiles: [], u: 0, v: 0, way: 0, run: false, fall: 0, steps: 0, cu: 0, cv: 0, bonus: 0 };
  for (let u = -2; u <= 1; u++) for (let v = -2; v <= 1; v++) s.tiles.push({ u, v, gem: false, gone: 0 });
  s.tiles.push({ u: 2, v: 0, gem: false, gone: 0 }, { u: 3, v: 0, gem: false, gone: 0 });
  while (s.tiles.length < 40) grow(s, random);
  return s;
}
export const under = (s: State, u = s.u, v = s.v): Tile | undefined => s.tiles.find((t) => Math.abs(t.u - u) <= 0.56 && Math.abs(t.v - v) <= 0.56);
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.fall) {
    s.fall += dt;
    if (s.fall > 0.8) s.over = true;
    return;
  }
  if (pressed(pad)) {
    if (s.run) s.way = s.way ? 0 : 1;
    s.run = true;
    s.noise.push('move');
  }
  if (!s.run) return;
  const go = pace(s.steps) * dt;
  if (s.way) s.v += go;
  else s.u += go;
  s.cu += (s.u - s.cu) * Math.min(1, 5 * dt);
  s.cv += (s.v - s.cv) * Math.min(1, 5 * dt);
  const now = Math.floor(s.u + s.v + 0.5);
  if (now > s.steps) {
    s.steps = now;
    s.score = s.steps + s.bonus;
    if (now % 50 === 0) s.noise.push('bonus');
  }
  const tile = under(s);
  if (!tile) {
    s.fall = 0.001;
    s.noise.push('bad');
    return;
  }
  const near = s.tiles.find((t) => t.gem && Math.hypot(t.u - s.u, t.v - s.v) < 0.5);
  if (near) {
    near.gem = false;
    s.bonus += 5;
    s.score = s.steps + s.bonus;
    s.noise.push('score');
  }
  for (const t of s.tiles) if (t.u + t.v < s.u + s.v - 2.2) t.gone += dt;
  s.tiles = s.tiles.filter((t) => t.gone < 0.7);
  while (s.tiles.at(-1)!.u + s.tiles.at(-1)!.v < s.u + s.v + 24) grow(s, random);
}
