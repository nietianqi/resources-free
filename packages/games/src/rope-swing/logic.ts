import type { Random, SoundName } from '@gp/game-sdk';
import type { Pad } from '../action/action.ts';

export const [W, H, REACH] = [380, 540, 250];
export interface Point { x: number; y: number }
export interface State { score: number; over: boolean; noise: SoundName[]; x: number; y: number; vx: number; vy: number; hooks: Point[]; stars: (Point & { got: boolean })[]; rope: { hook: Point; length: number } | null; far: number; bonus: number; wait: boolean }
const START = 60;
function grow(s: State, random: Random): void {
  while (s.hooks.at(-1)!.x < s.x + 900) {
    const last = s.hooks.at(-1)!;
    const hard = Math.min(1, last.x / 9000);
    const x = last.x + 125 + random() * (45 + 40 * hard);
    s.hooks.push({ x, y: 70 + random() * (70 + 60 * hard) });
    if (random() < 0.55) s.stars.push({ x: x - 60 - random() * 20, y: 250 + random() * 110, got: false });
  }
}
export function make(random: Random): State {
  const s: State = { score: 0, over: false, noise: [], x: START, y: 230, vx: 0, vy: 0, hooks: [{ x: 150, y: 80 }], stars: [], rope: null, far: 0, bonus: 0, wait: true };
  s.rope = { hook: s.hooks[0], length: Math.hypot(90, 150) };
  grow(s, random);
  return s;
}
/** The hook that a new rope catches: the closest one that is not behind the player. */
export function nearest(s: State): Point | null {
  const list = s.hooks.filter((p) => p.x > s.x - 25 && p.y < s.y - 15 && Math.hypot(p.x - s.x, p.y - s.y) < REACH);
  return list.sort((a, b) => Math.hypot(a.x - s.x - 60, a.y - s.y) - Math.hypot(b.x - s.x - 60, b.y - s.y))[0] ?? null;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  const hold = pad.held || pad.fire;
  // The first swing starts by itself and holds on until the player takes over.
  if (hold) s.wait = false;
  if (hold && !s.rope) {
    const hook = nearest(s);
    if (hook) {
      s.rope = { hook, length: Math.max(60, Math.hypot(hook.x - s.x, hook.y - s.y)) };
      s.noise.push('tap');
    }
  }
  if (!hold && !s.wait && s.rope) {
    s.rope = null;
    s.vy -= 70;
    s.noise.push('move');
  }
  s.vy += 820 * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.rope) {
    const { hook, length } = s.rope;
    const [dx, dy] = [s.x - hook.x, s.y - hook.y];
    const now = Math.hypot(dx, dy);
    if (now > length) {
      const [nx, ny] = [dx / now, dy / now];
      const out = s.vx * nx + s.vy * ny;
      s.x = hook.x + nx * length;
      s.y = hook.y + ny * length;
      if (out > 0) {
        s.vx -= out * nx;
        s.vy -= out * ny;
      }
      // A small push along the way forward keeps the swing alive.
      if (s.vx > 0 && Math.hypot(s.vx, s.vy) < 520) {
        s.vx += ny * 150 * dt;
        s.vy += nx * -150 * dt;
      }
    }
    // The rope gets a little shorter, so a low swing comes up again.
    if (s.rope.length > 90) s.rope.length -= 26 * dt;
  }
  s.vx = Math.max(-260, Math.min(480, s.vx));
  if (s.y < 12) {
    s.y = 12;
    s.vy = Math.max(0, s.vy);
  }
  for (const star of s.stars) if (!star.got && Math.hypot(star.x - s.x, star.y - s.y) < 30) {
    star.got = true;
    s.bonus += 5;
    s.noise.push('bonus');
  }
  s.far = Math.max(s.far, Math.floor((s.x - START) / 20));
  s.score = s.far + s.bonus;
  s.hooks = s.hooks.filter((p) => p.x > s.x - 500);
  s.stars = s.stars.filter((p) => p.x > s.x - 500);
  grow(s, random);
  if (s.y > H - 28) s.over = true;
}
