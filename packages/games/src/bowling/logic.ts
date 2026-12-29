import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Pad } from '../action/action.ts';

export const [W, H] = [360, 620];
/** The lane between its gutters. */
export const [LEFT, RIGHT, FOUL] = [90, 270, 540];
export const [BALL, PIN] = [17, 9];
export interface Pin { x: number; y: number; vx: number; vy: number; down: boolean; age: number; hx: number; hy: number }
export type Phase = 'place' | 'aim' | 'roll' | 'sweep';
export interface State { score: number; over: boolean; won?: boolean; noise: SoundName[]; rolls: number[]; phase: Phase; x: number; y: number; vx: number; vy: number; spin: number; gutter: boolean; clock: number; pins: Pin[]; start: number; touched: boolean }
export const rack = (): Pin[] => [0, 1, 2, 3].flatMap((row) => Array.from({ length: row + 1 }, (_, i) => ({ x: 180 + (i - row / 2) * 42, y: 150 - row * 36, vx: 0, vy: 0, down: false, age: 0, hx: 180 + (i - row / 2) * 42, hy: 150 - row * 36 })));
/** Splits the rolls into frames. The tenth one has up to three. */
export function frames(rolls: number[]): number[][] {
  const out: number[][] = [];
  let i = 0;
  while (out.length < 9 && i < rolls.length) {
    const n = rolls[i] === 10 ? 1 : 2;
    out.push(rolls.slice(i, i + n));
    i += n;
  }
  if (i < rolls.length) out.push(rolls.slice(i));
  return out;
}
/** Points after each frame that is settled: a strike adds the next two rolls, a spare the next one. */
export function totals(rolls: number[]): number[] {
  const out: number[] = [];
  let [i, sum] = [0, 0];
  for (let frame = 0; frame < 10; frame++) {
    const strike = rolls[i] === 10;
    const spare = !strike && rolls[i] + rolls[i + 1] === 10;
    const need = strike || spare ? 3 : 2;
    if (i + need > rolls.length) break;
    for (let k = 0; k < need; k++) sum += rolls[i + k];
    out.push(sum);
    i += strike ? 1 : 2;
  }
  return out;
}
export const finished = (rolls: number[]): boolean => totals(rolls).length === 10;
export const make = (): State => ({ score: 0, over: false, noise: [], rolls: [], phase: 'place', x: 180, y: FOUL, vx: 0, vy: 0, spin: 0, gutter: false, clock: 0, pins: rack(), start: 10, touched: false });
export const angle = (clock: number): number => Math.sin(clock * 2.3) * 0.135;
function hit(a: { x: number; y: number; vx: number; vy: number }, b: { x: number; y: number; vx: number; vy: number }, reach: number, ma: number, mb: number): boolean {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const d = Math.hypot(dx, dy);
  if (d >= reach || !d) return false;
  const [nx, ny] = [dx / d, dy / d];
  const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (into <= 0) return false;
  const push = (1.6 * into) / (1 / ma + 1 / mb);
  a.vx -= (push / ma) * nx;
  a.vy -= (push / ma) * ny;
  b.vx += (push / mb) * nx;
  b.vy += (push / mb) * ny;
  return true;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  s.clock += dt;
  const keys = Number(pad.right) - Number(pad.left);
  if (s.phase === 'place') {
    s.x += keys * 90 * dt;
    if (pad.tap) s.touched = true;
    if (pad.held && s.touched) s.x += clamp(pad.x - s.x, -500 * dt, 500 * dt);
    s.x = clamp(s.x, LEFT + BALL, RIGHT - BALL);
    if ((pad.release && s.touched) || pad.keys.includes('Space')) Object.assign(s, { phase: 'aim', clock: random() * 2.7, touched: false });
    return;
  }
  if (s.phase === 'aim') {
    if (!pad.tap && !pad.keys.includes('Space')) return;
    const a = angle(s.clock);
    Object.assign(s, { phase: 'roll', clock: 0, vx: Math.sin(a) * 470, vy: -Math.cos(a) * 470, spin: 0, touched: false });
    pad.x0 = pad.x;
    s.noise.push('move');
    return;
  }
  if (s.phase === 'roll') {
    // While the ball rolls it can be given some spin. It works best late on the lane.
    const want = keys || (pad.held ? clamp((pad.x - pad.x0) / 45, -1, 1) : 0);
    s.spin += clamp(want - s.spin, -2.4 * dt, 2.4 * dt);
    if (!s.gutter && s.y > 165) s.vx += s.spin * 72 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (!s.gutter && s.y > 170 && (s.x < LEFT || s.x > RIGHT)) {
      s.gutter = true;
      s.noise.push('bad');
    }
    if (s.gutter) {
      s.x = s.x < 180 ? LEFT - 13 : RIGHT + 13;
      s.vx = 0;
    }
    for (const p of s.pins) if (!s.gutter && !(p.down && p.age > 0.12) && hit(s, p, BALL + PIN, 5, 1)) {
      if (!p.down) s.noise.push('hit');
      p.down = true;
      p.vx += (random() - 0.5) * 150;
    }
    for (const p of s.pins) {
      if (!p.down) continue;
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const slow = Math.exp(-2.6 * dt);
      p.vx *= slow;
      p.vy *= slow;
      if (p.x < LEFT - 16 || p.x > RIGHT + 16) p.vx *= -0.5;
      // A falling pin is long, so it reaches further than one that stands.
      for (const q of s.pins) if (!q.down && p.age < 0.5 && Math.hypot(p.vx, p.vy) > 40 && hit(p, q, PIN * 2 + 3, 1, 1)) {
        q.down = true;
        q.vx += (random() - 0.5) * 110;
        s.noise.push('tap');
      }
    }
    const still = s.pins.every((p) => !p.down || p.age > 0.9);
    if ((s.y < -60 && still) || s.clock > 6) {
      const now = s.start - s.pins.filter((p) => !p.down).length;
      s.rolls.push(now);
      s.score = totals(s.rolls).at(-1) ?? 0;
      s.noise.push(s.pins.every((p) => p.down) ? 'bonus' : now ? 'score' : 'bad');
      Object.assign(s, { phase: 'sweep', clock: 0 });
    }
    return;
  }
  if (s.clock < 0.9) return;
  if (finished(s.rolls)) {
    Object.assign(s, { over: true, won: s.score >= 120 });
    return;
  }
  const last = frames(s.rolls);
  const now = last.at(-1)!;
  const tenth = last.length === 10;
  const clean = !tenth ? now[0] === 10 || now.length === 2 : now.at(-1) === 10 || (now.length === 2 && now[0] !== 10 && now[0] + now[1] === 10);
  s.pins = clean ? rack() : s.pins.filter((p) => !p.down);
  Object.assign(s, { phase: 'place', start: s.pins.length, x: 180, y: FOUL, vx: 0, vy: 0, spin: 0, gutter: false, touched: false });
}
