import type { Random, SoundName } from '@gp/game-sdk';
import type { Pad } from '../action/action.ts';

export const [W, H] = [480, 480];
export const RADIUS = [0, 13, 24, 40];
export const POINTS = [0, 100, 50, 20];
export interface Rock { x: number; y: number; vx: number; vy: number; size: number; spin: number; look: number }
export interface State { score: number; over: boolean; noise: SoundName[]; lives: number; wave: number; x: number; y: number; vx: number; vy: number; a: number; push: boolean; safe: number; reload: number; rocks: Rock[]; shots: { x: number; y: number; vx: number; vy: number; left: number }[]; booms: { x: number; y: number; age: number; r: number }[] }
const wrap = (v: number, size: number) => ((v % size) + size) % size;
/** Shortest way between two places on a sky without edges. */
export const gap = (a: number, b: number, size: number): number => wrap(b - a + size / 2, size) - size / 2;
function wave(s: State, random: Random): void {
  s.wave++;
  for (let i = 0; i < Math.min(9, 2 + s.wave); i++) {
    const turn = random() * 7;
    const pace = 28 + random() * 24 + s.wave * 4;
    const edge = random() < 0.5;
    const [x, y] = edge ? [wrap(s.x + W / 2 + random() * 80 - 40, W), random() * H] : [random() * W, wrap(s.y + H / 2 + random() * 80 - 40, H)];
    s.rocks.push({ x, y, vx: Math.cos(turn) * pace, vy: Math.sin(turn) * pace, size: 3, spin: random() * 2 - 1, look: random() * 9 });
  }
}
export function make(random: Random): State {
  const s: State = { score: 0, over: false, noise: [], lives: 3, wave: 0, x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, push: false, safe: 2, reload: 0.4, rocks: [], shots: [], booms: [] };
  wave(s, random);
  return s;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  s.push = pad.up;
  let turn = Number(pad.right) - Number(pad.left);
  if (pad.held) {
    // With a finger the ship turns towards it, and flies there when it is far away.
    const [dx, dy] = [pad.x - s.x, pad.y - s.y];
    const off = Math.atan2(Math.sin(Math.atan2(dy, dx) - s.a), Math.cos(Math.atan2(dy, dx) - s.a));
    turn = Math.max(-1, Math.min(1, off * 6));
    s.push = Math.hypot(dx, dy) > 110 && Math.abs(off) < 0.6;
  }
  s.a += turn * 4.4 * dt;
  if (s.push) {
    s.vx += Math.cos(s.a) * 230 * dt;
    s.vy += Math.sin(s.a) * 230 * dt;
  }
  const drag = Math.exp(-0.75 * dt);
  s.vx *= drag;
  s.vy *= drag;
  s.x = wrap(s.x + s.vx * dt, W);
  s.y = wrap(s.y + s.vy * dt, H);
  s.safe = Math.max(0, s.safe - dt);
  s.reload -= dt;
  if (s.reload <= 0) {
    s.reload = 0.24;
    s.shots.push({ x: s.x + Math.cos(s.a) * 16, y: s.y + Math.sin(s.a) * 16, vx: s.vx + Math.cos(s.a) * 420, vy: s.vy + Math.sin(s.a) * 420, left: 0.72 });
  }
  for (const b of s.booms) b.age += dt;
  s.booms = s.booms.filter((b) => b.age < 0.4);
  for (const r of s.rocks) {
    r.x = wrap(r.x + r.vx * dt, W);
    r.y = wrap(r.y + r.vy * dt, H);
  }
  for (const shot of s.shots) {
    shot.x = wrap(shot.x + shot.vx * dt, W);
    shot.y = wrap(shot.y + shot.vy * dt, H);
    shot.left -= dt;
    const hit = s.rocks.findIndex((r) => Math.hypot(gap(r.x, shot.x, W), gap(r.y, shot.y, H)) < RADIUS[r.size] + 3);
    if (hit < 0) continue;
    shot.left = 0;
    const [r] = s.rocks.splice(hit, 1);
    s.score += POINTS[r.size];
    s.noise.push(r.size === 1 ? 'score' : 'hit');
    s.booms.push({ x: r.x, y: r.y, age: 0, r: RADIUS[r.size] });
    if (r.size > 1) for (const side of [-1, 1]) {
      const way = Math.atan2(r.vy, r.vx) + side * (0.5 + random() * 0.7);
      const pace = Math.hypot(r.vx, r.vy) * (1.15 + random() * 0.35);
      s.rocks.push({ x: r.x, y: r.y, vx: Math.cos(way) * pace, vy: Math.sin(way) * pace, size: r.size - 1, spin: random() * 3 - 1.5, look: random() * 9 });
    }
  }
  s.shots = s.shots.filter((shot) => shot.left > 0);
  if (!s.safe && s.rocks.some((r) => Math.hypot(gap(r.x, s.x, W), gap(r.y, s.y, H)) < RADIUS[r.size] + 9)) {
    s.lives--;
    s.booms.push({ x: s.x, y: s.y, age: 0, r: 40 });
    s.noise.push('bad');
    if (!s.lives) s.over = true;
    else Object.assign(s, { x: W / 2, y: H / 2, vx: 0, vy: 0, safe: 2.5 });
  }
  if (!s.rocks.length) {
    s.noise.push('bonus');
    s.safe = Math.max(s.safe, 1.5);
    wave(s, random);
  }
}
