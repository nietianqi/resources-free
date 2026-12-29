import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Pad } from '../action/action.ts';

export const [W, H, R] = [400, 560, 17];
export const [RIM, PULL, GRAVITY] = [35, 130, 900];
export interface State { score: number; over: boolean; noise: SoundName[]; lives: number; made: number; run: number; x: number; y: number; vx: number; vy: number; fly: boolean; aim: [number, number]; hoop: { x: number; y: number; swing: number }; age: number; clean: boolean; scored: boolean; wait: number; keys: boolean; last: number }
/** The middle of the ring right now. After ten baskets it moves from side to side. */
export const hoopAt = (s: State): [number, number] => [s.hoop.x + Math.sin(s.age * 1.5) * s.hoop.swing, s.hoop.y];
function place(s: State, random: Random): void {
  const swing = s.made >= 10 ? Math.min(60, 20 + (s.made - 10) * 4) : 0;
  s.hoop = { x: 110 + random() * (W - 220), y: 150 + random() * 90, swing };
  Object.assign(s, { x: 70 + random() * (W - 140), y: H - 70, vx: 0, vy: 0, fly: false, aim: [0, -95], clean: true, scored: false, wait: 0, keys: false });
}
export function make(random: Random): State {
  const s = { score: 0, over: false, noise: [], lives: 3, made: 0, run: 0, age: 0, last: 0 } as unknown as State;
  place(s, random);
  s.hoop.x = W / 2;
  return s;
}
/** Speed of a throw for a pull of the finger. */
export const speed = ([x, y]: [number, number]): [number, number] => [x * 8.6, y * 8.6];
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  s.age += dt;
  if (!s.fly) {
    const [kx, ky] = [Number(pad.right) - Number(pad.left), Number(pad.down) - Number(pad.up)];
    if (kx || ky) {
      s.keys = true;
      s.aim = [clamp(s.aim[0] + kx * 45 * dt, -PULL, PULL), clamp(s.aim[1] + ky * 45 * dt, -PULL, -20)];
    }
    if (pad.held) {
      const [dx, dy] = [pad.x0 - pad.x, pad.y0 - pad.y];
      const long = Math.hypot(dx, dy);
      const k = long > PULL ? PULL / long : 1;
      s.aim = [dx * k, dy * k];
    }
    const thrown = (pad.release && Math.hypot(...s.aim) > 25 && s.aim[1] < -10) || (s.keys && pad.keys.includes('Space'));
    if (thrown) {
      [s.vx, s.vy] = speed(s.aim);
      s.fly = true;
      s.noise.push('move');
    }
    return;
  }
  const y0 = s.y;
  s.vy += GRAVITY * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.x < R || s.x > W - R) {
    s.x = clamp(s.x, R, W - R);
    s.vx *= -0.75;
    s.noise.push('tap');
  }
  const [hx, hy] = hoopAt(s);
  // The ring is two small points. On the way up the ball flies in front of them, on the way down it bounces off.
  if (s.vy > 0) for (const px of [hx - RIM, hx + RIM]) {
    const [dx, dy] = [s.x - px, s.y - hy];
    const d = Math.hypot(dx, dy) || 1;
    if (d >= R + 3) continue;
    const [nx, ny] = [dx / d, dy / d];
    const into = s.vx * nx + s.vy * ny;
    s.x = px + nx * (R + 3);
    s.y = hy + ny * (R + 3);
    if (into >= 0) continue;
    s.vx -= 1.6 * into * nx;
    s.vy -= 1.6 * into * ny;
    if (!s.scored) s.clean = false;
    s.noise.push('tap');
  }
  if (!s.scored && s.vy > 0 && y0 < hy && s.y >= hy && Math.abs(s.x - hx) < RIM - 4) {
    s.scored = true;
    s.made++;
    s.run = s.clean ? s.run + 1 : 0;
    s.last = s.clean ? 2 + Math.min(3, s.run - 1) : 1;
    s.score += s.last;
    s.noise.push(s.clean ? 'bonus' : 'score');
  }
  if (s.y < H + 40) return;
  if (!s.scored) {
    s.lives--;
    s.run = 0;
    s.last = 0;
    s.noise.push('bad');
    if (!s.lives) {
      s.over = true;
      return;
    }
  }
  place(s, random);
}
