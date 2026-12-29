import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Level, type Pad } from '../action/action.ts';

export const [W, H, G, HIT] = [640, 460, 190, 34];
/** How far off the computer aims at first, and how much of it is left after each shot. */
export const SKILL: Record<Level, { off: number; learn: number }> = { easy: { off: 130, learn: 0.78 }, medium: { off: 95, learn: 0.6 }, hard: { off: 70, learn: 0.42 } };
export interface Tank { x: number; life: number; angle: number }
export interface State { score: number; over: boolean; won?: boolean; noise: SoundName[]; level: Level; ground: number[]; tanks: [Tank, Tank]; turn: 0 | 1; wind: number; power: number; ball: { x: number; y: number; vx: number; vy: number } | null; trail: [number, number][]; last: [number, number][]; wait: number; think: number; off: number; boom: { x: number; y: number; age: number } | null; keys: boolean }
export const top = (s: State, x: number): number => s.ground[clamp(Math.round(x / 4), 0, s.ground.length - 1)];
export const [LOW, HIGH] = [150, 470];
export function make(random: Random, level: Level): State {
  const [a, b, c, d] = [random() * 7, random() * 7, 30 + random() * 45, random() * 90 - 15];
  const ground = Array.from({ length: W / 4 + 1 }, (_, i) => {
    const x = i * 4;
    return 345 - Math.sin(x / 95 + a) * c * 0.6 - Math.sin(x / 41 + b) * 9 - Math.exp(-(((x - 320) / 85) ** 2)) * d;
  });
  const s: State = { score: 0, over: false, noise: [], level, ground, tanks: [{ x: 70 + random() * 60, life: 3, angle: Math.PI / 4 }, { x: W - 70 - random() * 60, life: 3, angle: Math.PI * 0.75 }], turn: 0, wind: 0, power: 300, ball: null, trail: [], last: [], wait: 0, think: 0, off: (random() < 0.5 ? -1 : 1) * SKILL[level].off, boom: null, keys: false };
  // Flat ground under each tank.
  for (const t of s.tanks) {
    const y = top(s, t.x);
    for (let i = 0; i < ground.length; i++) if (Math.abs(i * 4 - t.x) < 20) ground[i] = y;
  }
  s.wind = Math.round((random() * 2 - 1) * 5);
  return s;
}
/** Sends a ball from a tank and tells where it comes down, or runs it step by step. */
export function start(s: State, tank: Tank, angle: number, power: number) {
  const y = top(s, tank.x) - 17;
  return { x: tank.x + Math.cos(angle) * 24, y: y - Math.sin(angle) * 24, vx: Math.cos(angle) * power, vy: -Math.sin(angle) * power };
}
function move(s: State, b: { x: number; y: number; vx: number; vy: number }, dt: number): boolean {
  b.vx += s.wind * 5 * dt;
  b.vy += G * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  return b.x < -60 || b.x > W + 60 || b.y > H + 20 || (b.x >= 0 && b.x <= W && b.y >= top(s, b.x)) || s.tanks.some((t) => Math.hypot(t.x - b.x, top(s, t.x) - 9 - b.y) < 15);
}
/** The strength that brings a shot of the computer closest to a place. */
export function solve(s: State, goal: number): { angle: number; power: number } {
  let [best, out] = [1e9, { angle: 2.3, power: 300 }];
  for (const angle of [2.1, 2.3, 2.5]) for (let power = LOW; power <= HIGH; power += 6) {
    const b = start(s, s.tanks[1], angle, power);
    for (let k = 0; k < 900 && !move(s, b, 1 / 60); k++);
    const miss = Math.abs(b.x - goal);
    if (miss < best) [best, out] = [miss, { angle, power }];
  }
  return out;
}
function burst(s: State, x: number, y: number): void {
  s.boom = { x, y, age: 0 };
  s.noise.push('hit');
  for (const t of s.tanks) {
    const d = Math.hypot(t.x - x, top(s, t.x) - 9 - y);
    if (d < 17) t.life -= 2;
    else if (d < HIT + 8) t.life--;
    else continue;
    t.life = Math.max(0, t.life);
    s.noise.push(t === s.tanks[1] ? 'bonus' : 'bad');
  }
  s.ground = s.ground.map((g, i) => {
    const dx = i * 4 - x;
    if (Math.abs(dx) >= HIT) return g;
    const deep = Math.sqrt(HIT * HIT - dx * dx);
    return g > y - deep ? Math.min(H - 24, Math.max(g, Math.min(g + deep, y + deep))) : g;
  });
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.boom && (s.boom.age += dt) > 0.5) s.boom = null;
  if (s.ball) {
    s.trail.push([s.ball.x, s.ball.y]);
    if (!move(s, s.ball, dt)) return;
    const { x, y } = s.ball;
    if (x > -20 && x < W + 20) burst(s, x, Math.min(y, H));
    if (s.turn === 0) s.last = s.trail.filter((_, i) => i % 9 === 0);
    s.ball = null;
    s.trail = [];
    s.wait = 1;
    return;
  }
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return;
    const dead = s.tanks.findIndex((t) => !t.life);
    if (dead >= 0) {
      Object.assign(s, { over: true, won: s.tanks[0].life > 0 });
      return;
    }
    s.turn = s.turn ? 0 : 1;
    s.think = 0.9;
    if (!s.turn) s.wind = clamp(s.wind + Math.round((random() * 2 - 1) * 2), -6, 6);
    return;
  }
  if (s.turn) {
    s.think -= dt;
    if (s.think > 0) return;
    const { angle, power } = solve(s, s.tanks[0].x + s.off * (0.7 + random() * 0.6));
    s.off *= -SKILL[s.level].learn;
    // It never gets perfect: some spread stays.
    if (Math.abs(s.off) < 14) s.off = (random() * 2 - 1) * (s.level === 'hard' ? 26 : 46);
    s.tanks[1].angle = angle;
    s.ball = start(s, s.tanks[1], angle, power);
    s.noise.push('move');
    return;
  }
  const me = s.tanks[0];
  const [turn, more] = [Number(pad.left) - Number(pad.right), Number(pad.up) - Number(pad.down)];
  if (turn || more) {
    s.keys = true;
    me.angle = clamp(me.angle + turn * 0.6 * dt, 0.1, Math.PI - 0.1);
    s.power = clamp(s.power + more * 90 * dt, LOW, HIGH);
  }
  if (pad.held) {
    // Like a bow: pull back from where the finger came down.
    const [dx, dy] = [pad.x0 - pad.x, pad.y - pad.y0];
    const far = Math.hypot(dx, dy);
    s.keys = false;
    if (far > 12) {
      me.angle = clamp(Math.atan2(dy, dx), 0.1, Math.PI - 0.1);
      s.power = clamp(LOW + (far - 12) * 1.55, LOW, HIGH);
    }
  }
  const far = Math.hypot(pad.x - pad.x0, pad.y - pad.y0);
  if ((pad.release && far > 24) || pad.keys.includes('Space')) {
    s.ball = start(s, me, me.angle, s.power);
    s.noise.push('move');
  }
}
