import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Pad } from '../action/action.ts';

export const [W, H, ARROWS] = [400, 520, 10];
export const [CX, CY] = [200, 200];
/** Three distances. Further away the target looks smaller and the wind has more time. */
export const RANGES = [{ from: 0, metres: 30, r: 118, wind: 0 }, { from: 3, metres: 50, r: 88, wind: 26 }, { from: 7, metres: 70, r: 62, wind: 44 }];
export const rangeOf = (arrow: number) => RANGES.findLast((v) => arrow >= v.from)!;
export interface State { score: number; over: boolean; won?: boolean; noise: SoundName[]; shot: number; x: number; y: number; draw: number; sway: number; wind: number; hits: { x: number; y: number; points: number }[]; fly: number; land: [number, number]; keys: boolean; wait: number }
const fresh = (s: State, random: Random) => {
  s.wind = Math.round((random() * 2 - 1) * 10) / 10;
  if (Math.abs(s.wind) < 0.2) s.wind = 0.2;
  Object.assign(s, { x: CX + (random() - 0.5) * 130, y: CY + 80 + random() * 50, draw: 0, fly: 0, wait: 0 });
};
export function make(random: Random): State {
  const s = { score: 0, over: false, noise: [], shot: 0, sway: random() * 9, hits: [], land: [0, 0], keys: false } as unknown as State;
  fresh(s, random);
  return s;
}
/** How far the sight wanders. Drawing the bow calms it for a moment, holding too long makes the arm shake. */
export const shake = (draw: number): number => (draw <= 0 ? 15 : draw < 1.1 ? 15 - 8 * (draw / 1.1) : draw < 2 ? 7 : Math.min(28, 7 + (draw - 2) * 10));
export function sight(s: State): [number, number] {
  const k = shake(s.draw);
  return [s.x + Math.sin(s.sway * 1.7) * k + Math.sin(s.sway * 4.1) * k * 0.3, s.y + Math.cos(s.sway * 1.3) * k + Math.cos(s.sway * 3.3) * k * 0.3];
}
/** Points for a hit: ten rings of the same width. */
export const points = (dx: number, dy: number, r: number): number => Math.max(0, 10 - Math.floor((Math.hypot(dx, dy) / r) * 10));
export const drift = (s: State): number => s.wind * rangeOf(s.shot).wind;
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  s.sway += dt;
  if (s.fly > 0) {
    s.fly += dt / 0.4;
    if (s.fly < 1) return;
    s.fly = 0;
    const n = points(s.land[0] - CX, s.land[1] - CY, rangeOf(s.shot).r);
    s.hits.push({ x: s.land[0], y: s.land[1], points: n });
    s.score += n;
    s.noise.push(n >= 9 ? 'bonus' : n ? 'score' : 'bad');
    s.wait = 0.9;
    return;
  }
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return;
    const before = rangeOf(s.shot);
    s.shot++;
    if (s.shot >= ARROWS) {
      s.over = true;
      s.won = s.score >= 70;
      return;
    }
    if (rangeOf(s.shot) !== before) s.hits = [];
    fresh(s, random);
    return;
  }
  const [kx, ky] = [Number(pad.right) - Number(pad.left), Number(pad.down) - Number(pad.up)];
  s.x += kx * 70 * dt;
  s.y += ky * 70 * dt;
  if (pad.held) {
    // The sight follows the way of the finger, not its place, so nothing is hidden.
    s.x += (pad.x - pad.x0) * 0.6;
    s.y += (pad.y - pad.y0) * 0.6;
    pad.x0 = pad.x;
    pad.y0 = pad.y;
  }
  s.x = clamp(s.x, 40, W - 40);
  s.y = clamp(s.y, 40, 360);
  const pull = pad.held || pad.fire;
  if (pull) s.draw += dt;
  else if (s.draw > 0.35) {
    const [x, y] = sight(s);
    s.land = [x + drift(s), y];
    s.fly = 0.001;
    s.noise.push('move');
  } else s.draw = 0;
}
