import type { Random, SoundName } from '@gp/game-sdk';
import type { Pad } from '../action/action.ts';

export const [W, H, R] = [360, 600, 8];
type P = [number, number];
/** Walls. The ball bounces off every line. */
export const WALLS: [P, P, number][] = [
  [[12, 90], [12, 455], 0.45], [[348, 90], [348, 455], 0.45],
  ...arc(180, 180, 168, 168, 14),
  [[12, 455], [96, 512], 0.3], [[348, 455], [264, 512], 0.3],
  [[44, 350], [44, 424], 0.4], [[44, 424], [92, 456], 0.3], [[44, 350], [92, 456], 0.95],
  [[316, 350], [316, 424], 0.4], [[316, 424], [268, 456], 0.3], [[316, 350], [268, 456], 0.95],
  [[150, 60], [150, 88], 0.4], [[210, 60], [210, 88], 0.4],
];
function arc(cx: number, cy: number, rx: number, ry: number, n: number): [P, P, number][] {
  const at = (i: number): P => [cx - Math.cos((i / n) * Math.PI) * rx, cy - Math.sin((i / n) * Math.PI) * ry];
  return Array.from({ length: n }, (_, i): [P, P, number] => [at(i), at(i + 1), 0.45]);
}
export const BUMPERS: [number, number, number][] = [[115, 175, 24], [245, 175, 24], [180, 245, 24]];
export const TARGETS: P[] = [[34, 245], [34, 275], [34, 305], [326, 245], [326, 275], [326, 305]];
export const LANES = [105, 180, 255];
/** Turning points of the two flippers, their length and their angles at rest and up. */
export const FLIP = { y: 512, left: 100, right: 260, length: 66, rest: 0.5, up: -0.5 };
export interface State { score: number; over: boolean; noise: SoundName[]; balls: number; x: number; y: number; vx: number; vy: number; wait: number; flips: [number, number]; lit: boolean[]; lanes: boolean[]; times: number; flash: number[]; still: number }
function serve(s: State, random: Random): void {
  Object.assign(s, { x: 60 + random() * 240, y: 70, vx: (random() - 0.5) * 240, vy: 40, wait: 1, still: 0 });
}
export function make(random: Random): State {
  const s: State = { score: 0, over: false, noise: [], balls: 3, x: 0, y: 0, vx: 0, vy: 0, wait: 0, flips: [FLIP.rest, FLIP.rest], lit: TARGETS.map(() => false), lanes: LANES.map(() => false), times: 1, flash: BUMPERS.map(() => 0), still: 0 };
  serve(s, random);
  return s;
}
/** The tip of a flipper for its angle. */
export const tip = (side: 0 | 1, angle: number): P => [side ? FLIP.right - Math.cos(angle) * FLIP.length : FLIP.left + Math.cos(angle) * FLIP.length, FLIP.y + Math.sin(angle) * FLIP.length];
function bounce(s: State, [ax, ay]: P, [bx, by]: P, thick: number, bounce: number, move?: (x: number, y: number) => P): boolean {
  const [ex, ey] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((s.x - ax) * ex + (s.y - ay) * ey) / (ex * ex + ey * ey || 1)));
  const [px, py] = [ax + ex * t, ay + ey * t];
  const [dx, dy] = [s.x - px, s.y - py];
  const d = Math.hypot(dx, dy) || 0.01;
  if (d >= R + thick) return false;
  const [nx, ny] = [dx / d, dy / d];
  s.x = px + nx * (R + thick);
  s.y = py + ny * (R + thick);
  const [mx, my] = move?.(px, py) ?? [0, 0];
  const into = (s.vx - mx) * nx + (s.vy - my) * ny;
  if (into >= 0) return false;
  s.vx -= (1 + bounce) * into * nx;
  s.vy -= (1 + bounce) * into * ny;
  return into < -60;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  const up = [pad.left || (pad.held && pad.x < W / 2), pad.right || (pad.held && pad.x >= W / 2)];
  s.flash = s.flash.map((v) => Math.max(0, v - dt));
  for (const side of [0, 1] as const) if ((pad.tap && up[side] && pad.held) || pad.keys.includes(side ? 'ArrowRight' : 'ArrowLeft')) s.noise.push('move');
  if (s.wait > 0) s.wait -= dt;
  const n = 4;
  const h = dt / n;
  for (let k = 0; k < n; k++) {
    const spin = [0, 0];
    for (const side of [0, 1] as const) {
      const before = s.flips[side];
      s.flips[side] = up[side] ? Math.max(FLIP.up, before - 15 * h) : Math.min(FLIP.rest, before + 9 * h);
      spin[side] = (s.flips[side] - before) / h;
    }
    if (s.wait > 0) continue;
    s.vy += 620 * h;
    const v = Math.hypot(s.vx, s.vy);
    if (v > 950) {
      s.vx *= 950 / v;
      s.vy *= 950 / v;
    }
    s.x += s.vx * h;
    s.y += s.vy * h;
    for (const [a, b, soft] of WALLS) if (bounce(s, a, b, 3, soft) && soft > 0.9) {
      s.score += 10 * s.times;
      s.noise.push('tap');
    }
    for (const side of [0, 1] as const) {
      const pivot: P = [side ? FLIP.right : FLIP.left, FLIP.y];
      const w = side ? -spin[1] : spin[0];
      bounce(s, pivot, tip(side, s.flips[side]), 7, 0.35, (x, y) => [-w * (y - pivot[1]), w * (x - pivot[0])]);
    }
    BUMPERS.forEach(([x, y, r], i) => {
      const [dx, dy] = [s.x - x, s.y - y];
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= r + R) return;
      s.x = x + (dx / d) * (r + R);
      s.y = y + (dy / d) * (r + R);
      const pace = Math.max(330, Math.hypot(s.vx, s.vy) * 0.9);
      const turn = Math.atan2(dy, dx) + (random() - 0.5) * 0.2;
      s.vx = Math.cos(turn) * pace;
      s.vy = Math.sin(turn) * pace;
      s.score += 100 * s.times;
      s.flash[i] = 0.18;
      s.noise.push('hit');
    });
    TARGETS.forEach(([x, y], i) => {
      if (s.lit[i] || !bounce(s, [x, y - 11], [x, y + 11], 4, 0.5)) return;
      s.lit[i] = true;
      s.score += 250 * s.times;
      s.noise.push('score');
      if (!s.lit.every(Boolean)) return;
      s.score += 5000 * s.times;
      s.lit = s.lit.map(() => false);
      s.noise.push('bonus');
    });
    LANES.forEach((x, i) => {
      if (s.lanes[i] || Math.abs(s.x - x) > 26 || Math.abs(s.y - 74) > 8) return;
      s.lanes[i] = true;
      s.score += 50 * s.times;
      s.noise.push('tap');
      if (!s.lanes.every(Boolean)) return;
      s.times = Math.min(5, s.times + 1);
      s.lanes = s.lanes.map(() => false);
      s.noise.push('bonus');
    });
  }
  // A ball that has come to rest somewhere gets a push.
  s.still = Math.hypot(s.vx, s.vy) < 12 && s.wait <= 0 && s.y < 470 ? s.still + dt : 0;
  if (s.still > 1.5) {
    s.vx = (random() - 0.5) * 300;
    s.vy = -260;
    s.still = 0;
  }
  if (s.y < H + 20) return;
  s.balls--;
  s.times = 1;
  s.lanes = s.lanes.map(() => false);
  s.noise.push('bad');
  if (s.balls) serve(s, random);
  else s.over = true;
}
