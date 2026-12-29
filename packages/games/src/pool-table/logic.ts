import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Level, type Pad } from '../action/action.ts';

export const [W, H, R, EDGE] = [360, 640, 10.5, 30];
export const COUNT: Record<Level, number> = { easy: 6, medium: 10, hard: 15 };
export const HOLES: [number, number, number][] = [[EDGE, EDGE, 21], [W - EDGE, EDGE, 21], [EDGE - 5, H / 2, 19], [W - EDGE + 5, H / 2, 19], [EDGE, H - EDGE, 21], [W - EDGE, H - EDGE, 21]];
export interface Ball { n: number; x: number; y: number; vx: number; vy: number; in: boolean }
export interface State { score: number; over: boolean; won?: boolean; noise: SoundName[]; balls: Ball[]; aim: number; power: number; moving: boolean; keys: boolean; foul: number }
export const TOP = 1150;
export function make(random: Random, level: Level): State {
  const balls: Ball[] = [{ n: 0, x: W / 2, y: 480, vx: 0, vy: 0, in: false }];
  for (let row = 0; balls.length <= COUNT[level]; row++) for (let i = 0; i <= row && balls.length <= COUNT[level]; i++) {
    balls.push({ n: balls.length, x: W / 2 + (i - row / 2) * (2 * R + 0.8) + (random() - 0.5) * 0.5, y: 210 - row * (R * 1.76 + 0.6), vx: 0, vy: 0, in: false });
  }
  return { score: 0, over: false, noise: [], balls, aim: -Math.PI / 2, power: 0, moving: false, keys: false, foul: 0 };
}
/** The way of the white ball until it touches a ball or a cushion. */
export function look(s: State): { x: number; y: number; ball: Ball | null } {
  const white = s.balls[0];
  const [dx, dy] = [Math.cos(s.aim), Math.sin(s.aim)];
  let [far, ball] = [1e9, null as Ball | null];
  for (const b of s.balls.slice(1)) if (!b.in) {
    const [px, py] = [b.x - white.x, b.y - white.y];
    const along = px * dx + py * dy;
    const off = Math.abs(px * dy - py * dx);
    if (along <= 0 || off >= 2 * R) continue;
    const d = along - Math.sqrt(4 * R * R - off * off);
    if (d < far) [far, ball] = [d, b];
  }
  const wall = Math.min(dx > 0 ? (W - EDGE - R - white.x) / dx : dx < 0 ? (EDGE + R - white.x) / dx : 1e9, dy > 0 ? (H - EDGE - R - white.y) / dy : dy < 0 ? (EDGE + R - white.y) / dy : 1e9);
  if (wall < far) [far, ball] = [wall, null];
  return { x: white.x + dx * far, y: white.y + dy * far, ball };
}
export function step(s: State, dt: number, pad: Pad): void {
  const white = s.balls[0];
  if (!s.moving) {
    const [turn, more] = [Number(pad.right) - Number(pad.left), Number(pad.up) - Number(pad.down)];
    if (turn || more) {
      if (!s.keys) s.power = 0.5;
      s.keys = true;
      s.aim += turn * 0.7 * dt;
      s.power = clamp(s.power + more * 0.6 * dt, 0.08, 1);
    }
    if (pad.held) {
      // Pulling back like a cue: the ball goes the other way, further pulls are stronger.
      const [dx, dy] = [pad.x0 - pad.x, pad.y0 - pad.y];
      const long = Math.hypot(dx, dy);
      s.keys = false;
      s.power = clamp((long - 14) / 170, 0, 1);
      if (long > 14) s.aim = Math.atan2(dy, dx);
    }
    if ((pad.release && !s.keys && s.power > 0.03) || (s.keys && pad.keys.includes('Space'))) {
      const v = 90 + (TOP - 90) * s.power ** 1.35;
      white.vx = Math.cos(s.aim) * v;
      white.vy = Math.sin(s.aim) * v;
      s.moving = true;
      s.score++;
      s.noise.push('hit');
    } else if (pad.release) s.power = 0;
    return;
  }
  const on = s.balls.filter((b) => !b.in);
  let moving = false;
  for (const b of on) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const v = Math.hypot(b.vx, b.vy);
    const now = Math.max(0, v * Math.exp(-0.55 * dt) - 34 * dt);
    if (now < 3) b.vx = b.vy = 0;
    else {
      b.vx *= now / v;
      b.vy *= now / v;
      moving = true;
    }
    const hole = HOLES.find(([x, y, r]) => Math.hypot(b.x - x, b.y - y) < r);
    if (hole) {
      b.in = true;
      b.vx = b.vy = 0;
      s.noise.push(b.n ? 'score' : 'bad');
      continue;
    }
    const near = HOLES.some(([x, y, r]) => Math.hypot(b.x - x, b.y - y) < r + R * 0.75);
    if (near) continue;
    if (b.x < EDGE + R || b.x > W - EDGE - R) {
      b.x = clamp(b.x, EDGE + R, W - EDGE - R);
      b.vx *= -0.8;
      s.noise.push('tap');
    }
    if (b.y < EDGE + R || b.y > H - EDGE - R) {
      b.y = clamp(b.y, EDGE + R, H - EDGE - R);
      b.vy *= -0.8;
      s.noise.push('tap');
    }
  }
  for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
    const [a, b] = [on[i], on[j]];
    if (a.in || b.in) continue;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const d = Math.hypot(dx, dy);
    if (d >= 2 * R || !d) continue;
    const [nx, ny] = [dx / d, dy / d];
    const push = (2 * R - d) / 2;
    a.x -= nx * push;
    a.y -= ny * push;
    b.x += nx * push;
    b.y += ny * push;
    const into = ((a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 0.97;
    if (into <= 0) continue;
    a.vx -= into * nx;
    a.vy -= into * ny;
    b.vx += into * nx;
    b.vy += into * ny;
    if (into > 25) s.noise.push('tap');
  }
  if (moving) return;
  s.moving = false;
  s.power = s.keys ? 0.5 : 0;
  if (s.balls.slice(1).every((b) => b.in)) {
    // The last ball only counts when the white one stays on the table.
    if (white.in) s.score++;
    Object.assign(s, { over: true, won: true });
  } else if (white.in) {
    s.score++;
    s.foul++;
    const free = (x: number, y: number) => s.balls.every((b) => b.in || Math.hypot(b.x - x, b.y - y) > 2 * R + 1);
    let [x, y] = [W / 2, 480];
    for (let k = 0; !free(x, y) && k < 400; k++) [x, y] = [EDGE + 20 + ((k * 47) % (W - 2 * EDGE - 40)), 480 + ((k * 31) % 100)];
    Object.assign(white, { x, y, in: false });
  }
}
