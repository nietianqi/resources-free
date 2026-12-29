import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Pad } from '../action/action.ts';

export const [W, H, LINE] = [360, 560, 120];
/** The inside of the box. */
export const BOX = { left: 14, right: 346, floor: 546 };
export const SIZE = [13, 18, 24, 29, 35, 42, 50, 58, 67, 77, 89];
export const POINTS = SIZE.map((_, i) => ((i + 1) * (i + 2)) / 2);
export interface Ball { x: number; y: number; px: number; py: number; kind: number; turn: number; age: number; high: number }
export interface State { score: number; over: boolean; noise: SoundName[]; balls: Ball[]; x: number; now: number; next: number; wait: number; big: number; pops: { x: number; y: number; r: number; age: number }[]; end: number; aim: boolean }
const pick = (random: Random) => Math.floor(random() * 5);
export const make = (random: Random): State => ({ score: 0, over: false, noise: [], balls: [], x: W / 2, now: pick(random), next: pick(random), wait: 0, big: 0, pops: [], end: 0, aim: false });
export function drop(s: State, random: Random): void {
  const r = SIZE[s.now];
  const x = clamp(s.x, BOX.left + r, BOX.right - r) + (random() - 0.5) * 0.4;
  s.balls.push({ x, y: 80, px: x, py: 78, kind: s.now, turn: 0, age: 0, high: 0 });
  s.now = s.next;
  s.next = pick(random);
  s.wait = 0.55;
  s.noise.push('move');
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.end > 0) {
    s.end -= dt;
    if (s.end <= 0) s.over = true;
    return;
  }
  s.wait = Math.max(0, s.wait - dt);
  s.x += (Number(pad.right) - Number(pad.left)) * 230 * dt;
  if (pad.tap) s.aim = true;
  if (pad.held && s.aim) s.x = pad.x;
  s.x = clamp(s.x, BOX.left + SIZE[s.now], BOX.right - SIZE[s.now]);
  if (((pad.release && s.aim) || pad.keys.includes('Space') || pad.keys.includes('ArrowDown')) && !s.wait) drop(s, random);
  if (pad.release) s.aim = false;
  for (const p of s.pops) p.age += dt;
  s.pops = s.pops.filter((p) => p.age < 0.35);
  // Places instead of speeds: the way since the last step is the speed.
  for (const b of s.balls) {
    const [vx, vy] = [clamp(b.x - b.px, -5, 5) * 0.996, clamp(b.y - b.py, -6, 6) * 0.996];
    b.px = b.x;
    b.py = b.y;
    b.x += vx;
    b.y += vy + 1300 * dt * dt;
    b.age += dt;
    b.turn += vx / SIZE[b.kind];
  }
  const gone = new Set<Ball>();
  const fresh: Ball[] = [];
  for (let round = 0; round < 7; round++) {
    for (let i = 0; i < s.balls.length; i++) for (let j = i + 1; j < s.balls.length; j++) {
      const [a, b] = [s.balls[i], s.balls[j]];
      if (gone.has(a) || gone.has(b)) continue;
      const [ra, rb] = [SIZE[a.kind], SIZE[b.kind]];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const d = Math.hypot(dx, dy) || 0.01;
      const over = ra + rb - d;
      if (over <= 0) continue;
      if (a.kind === b.kind) {
        gone.add(a).add(b);
        const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
        s.score += POINTS[a.kind];
        s.pops.push({ x, y, r: ra, age: 0 });
        if (a.kind < SIZE.length - 1) {
          fresh.push({ x, y, px: x, py: y, kind: a.kind + 1, turn: a.turn, age: 0, high: 0 });
          s.big = Math.max(s.big, a.kind + 1);
        }
        s.noise.push(a.kind > 4 ? 'bonus' : 'score');
        continue;
      }
      const [ma, mb] = [ra * ra, rb * rb];
      const push = (over * 0.82) / d;
      a.x -= dx * push * (mb / (ma + mb));
      a.y -= dy * push * (mb / (ma + mb));
      b.x += dx * push * (ma / (ma + mb));
      b.y += dy * push * (ma / (ma + mb));
    }
    for (const b of s.balls) {
      const r = SIZE[b.kind];
      b.x = clamp(b.x, BOX.left + r, BOX.right - r);
      if (b.y > BOX.floor - r) {
        b.y = BOX.floor - r;
        // Friction on the floor.
        b.px += (b.x - b.px) * 0.03;
      }
    }
  }
  if (gone.size) s.balls = [...s.balls.filter((b) => !gone.has(b)), ...fresh];
  for (const b of s.balls) {
    // Pushing apart must not turn into speed, or the pile would never rest.
    const [vx, vy] = [b.x - b.px, b.y - b.py];
    if (Math.hypot(vx, vy) < 0.035) [b.px, b.py] = [b.x, b.y];
    b.high = b.age > 0.8 && b.y - SIZE[b.kind] < LINE ? b.high + dt : 0;
    if (b.high > 1.4) {
      s.end = 1;
      s.noise.push('bad');
    }
  }
}
