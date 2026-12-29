import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Pad } from '../action/action.ts';

export const [W, H, COLS, ROWS] = [400, 540, 8, 5];
export const [SHIP, SHIELD] = [500, 418];
export const POINTS = [40, 30, 20, 20, 10];
export interface Shot { x: number; y: number; vy: number }
export interface State { score: number; over: boolean; noise: SoundName[]; lives: number; wave: number; x: number; rows: boolean[]; ox: number; oy: number; way: number; beat: number; frame: number; shot: Shot | null; bombs: Shot[]; shields: Set<string>; saucer: { x: number; way: number } | null; next: number; safe: number; booms: { x: number; y: number; age: number; text?: string }[]; end: number }
export const place = (s: State, i: number): [number, number] => [s.ox + (i % COLS) * 38, s.oy + Math.floor(i / COLS) * 33];
function open(s: State): void {
  s.wave++;
  Object.assign(s, { rows: Array(COLS * ROWS).fill(true), ox: 52, oy: 78 + Math.min(4, s.wave - 1) * 14, way: 1, beat: 0, shot: null, bombs: [], next: 12, saucer: null });
  // Shields made of small blocks, with an arch at the bottom.
  s.shields = new Set();
  for (let k = 0; k < 4; k++) for (let x = 0; x < 8; x++) for (let y = 0; y < 6; y++) {
    if ((y === 0 && (x === 0 || x === 7)) || (y > 3 && x > 2 && x < 5)) continue;
    s.shields.add(`${40 + k * 92 + x * 6},${SHIELD + y * 6}`);
  }
}
export function make(): State {
  const s = { score: 0, over: false, noise: [], lives: 3, wave: 0, x: W / 2, frame: 0, safe: 0, booms: [], end: 0 } as unknown as State;
  open(s);
  return s;
}
/** Removes the shield blocks near a shot. */
function chip(s: State, x: number, y: number, r: number): boolean {
  if (y < SHIELD - 8 || y > SHIELD + 44) return false;
  let hit = false;
  for (const k of s.shields) {
    const [a, b] = k.split(',').map(Number);
    if (Math.abs(a + 3 - x) < 4.5 && Math.abs(b + 3 - y) < 6) hit = true;
  }
  if (hit) for (const k of s.shields) {
    const [a, b] = k.split(',').map(Number);
    if (Math.hypot(a + 3 - x, b + 3 - y) < r) s.shields.delete(k);
  }
  return hit;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  for (const b of s.booms) b.age += dt;
  s.booms = s.booms.filter((b) => b.age < 0.5);
  if (s.end > 0) {
    s.end -= dt;
    if (s.end <= 0) {
      if (s.lives) open(s);
      else s.over = true;
    }
    return;
  }
  s.safe = Math.max(0, s.safe - dt);
  const keys = Number(pad.right) - Number(pad.left);
  if (keys) s.x += keys * 230 * dt;
  else if (pad.held) s.x += clamp(pad.x - s.x, -290 * dt, 290 * dt);
  s.x = clamp(s.x, 20, W - 20);
  // Only one shot is in the air, so aiming matters. A finger on the screen fires all the time.
  if (!s.shot && (pad.held || pad.fire || pad.up || pad.keys.includes('Space'))) {
    s.shot = { x: s.x, y: SHIP - 16, vy: -560 };
    s.noise.push('move');
  }
  const alive = s.rows.flatMap((on, i) => (on ? [i] : []));
  // The fewer are left, the faster they step.
  s.beat += dt;
  const pause = Math.max(0.045, (0.09 + 0.62 * (alive.length / (COLS * ROWS))) * 0.9 ** (s.wave - 1));
  if (s.beat >= pause) {
    s.beat = 0;
    s.frame++;
    const xs = alive.map((i) => place(s, i)[0]);
    if ((s.way > 0 && Math.max(...xs) + 26 > W) || (s.way < 0 && Math.min(...xs) - 26 < 0)) {
      s.way = -s.way;
      s.oy += 14;
    } else s.ox += s.way * 8;
  }
  if (random() < dt * Math.min(2.4, 0.75 + s.wave * 0.2) && s.bombs.length < 3 + s.wave) {
    // Only the lowest one of a column can drop something. Every third one aims.
    const low = alive.filter((i) => !alive.some((j) => j > i && j % COLS === i % COLS));
    const from = random() < 0.35 ? low.sort((a, b) => Math.abs(place(s, a)[0] - s.x) - Math.abs(place(s, b)[0] - s.x))[0] : low[Math.floor(random() * low.length)];
    const [x, y] = place(s, from);
    s.bombs.push({ x, y: y + 12, vy: 165 + s.wave * 12 });
  }
  s.next -= dt;
  if (s.next <= 0 && !s.saucer) {
    const way = random() < 0.5 ? 1 : -1;
    s.saucer = { x: way > 0 ? -24 : W + 24, way };
    s.next = 15 + random() * 10;
  }
  if (s.saucer) {
    s.saucer.x += s.saucer.way * 92 * dt;
    if (s.saucer.x < -30 || s.saucer.x > W + 30) s.saucer = null;
  }
  if (s.shot) {
    const { shot } = s;
    shot.y += shot.vy * dt;
    const hit = alive.find((i) => {
      const [x, y] = place(s, i);
      return Math.abs(x - shot.x) < 15 && Math.abs(y - shot.y) < 12;
    });
    if (hit !== undefined) {
      s.rows[hit] = false;
      const [x, y] = place(s, hit);
      s.score += POINTS[Math.floor(hit / COLS)];
      s.booms.push({ x, y, age: 0 });
      s.noise.push('score');
      s.shot = null;
    } else if (s.saucer && Math.abs(s.saucer.x - shot.x) < 21 && Math.abs(shot.y - 42) < 12) {
      const value = [50, 100, 150, 300][Math.floor(random() * 4)];
      s.score += value;
      s.booms.push({ x: s.saucer.x, y: 42, age: 0, text: String(value) });
      s.noise.push('bonus');
      s.saucer = null;
      s.shot = null;
    } else if (shot.y < 16 || chip(s, shot.x, shot.y, 7)) s.shot = null;
  }
  for (const b of s.bombs) {
    b.y += b.vy * dt;
    if (chip(s, b.x, b.y, 11)) b.y = H + 99;
    else if (s.shot && Math.abs(s.shot.x - b.x) < 6 && Math.abs(s.shot.y - b.y) < 12) {
      b.y = H + 99;
      s.shot = null;
      s.noise.push('tap');
    } else if (!s.safe && Math.abs(b.x - s.x) < 17 && Math.abs(b.y - SHIP) < 12) {
      b.y = H + 99;
      s.lives--;
      s.safe = 2;
      s.booms.push({ x: s.x, y: SHIP, age: 0 });
      s.noise.push('bad');
    }
  }
  s.bombs = s.bombs.filter((b) => b.y < H);
  const low = Math.max(...alive.map((i) => place(s, i)[1]));
  if (low > SHIELD - 14) for (const k of s.shields) if (Number(k.split(',')[1]) < low + 14) s.shields.delete(k);
  if (low > SHIP - 26) s.lives = 0;
  if (!s.lives) s.end = 1;
  else if (!s.rows.some(Boolean)) {
    s.end = 1;
    s.score += 100 * s.wave;
    s.noise.push('win');
  }
}
