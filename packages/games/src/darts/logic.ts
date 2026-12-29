import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Pad } from '../action/action.ts';

export const [W, H, START] = [400, 520, 301];
export const [CX, CY, R] = [200, 205, 150];
export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
/** Edges of the rings as parts of the radius: bull, outer bull, triple, double. */
export const RINGS = { bull: 0.05, outer: 0.115, triple: [0.56, 0.65], double: [0.91, 1] };
export interface Hit { x: number; y: number; points: number; name: string }
export interface State { score: number; over: boolean; won?: boolean; noise: SoundName[]; left: number; begin: number; turn: Hit[]; x: number; y: number; clock: number; fly: number; land: [number, number]; wait: number; bust: boolean; aiming: boolean }
export const make = (): State => ({ score: 0, over: false, noise: [], left: START, begin: START, turn: [], x: CX, y: CY - R * 0.6, clock: 0, fly: 0, land: [0, 0], wait: 0, bust: false, aiming: false });
/** The ring around the aim closes and opens. Its size is how far a dart can miss. */
export const spread = (clock: number): number => 5 + 17 * (0.5 + 0.5 * Math.cos(clock * 3.6));
export function read(dx: number, dy: number): { points: number; name: string } {
  const d = Math.hypot(dx, dy) / R;
  if (d <= RINGS.bull) return { points: 50, name: '50' };
  if (d <= RINGS.outer) return { points: 25, name: '25' };
  if (d > 1) return { points: 0, name: '0' };
  const n = ORDER[Math.floor((((Math.atan2(dx, -dy) / (Math.PI * 2)) * 20 + 20.5) % 20))];
  if (d >= RINGS.double[0]) return { points: 2 * n, name: `2×${n}` };
  if (d >= RINGS.triple[0] && d <= RINGS.triple[1]) return { points: 3 * n, name: `3×${n}` };
  return { points: n, name: String(n) };
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  s.clock += dt;
  if (s.fly > 0) {
    s.fly += dt / 0.22;
    if (s.fly < 1) return;
    s.fly = 0;
    const hit = read(s.land[0] - CX, s.land[1] - CY);
    s.turn.push({ x: s.land[0], y: s.land[1], ...hit });
    s.score++;
    s.noise.push(hit.points >= 40 ? 'bonus' : hit.points ? 'tap' : 'bad');
    s.left -= hit.points;
    s.bust = s.left < 0;
    if (s.bust) s.noise.push('bad');
    s.wait = s.left === 0 || s.bust || s.turn.length === 3 ? 1.1 : 0.25;
    return;
  }
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return;
    if (s.left === 0) Object.assign(s, { over: true, won: true });
    else if (s.bust || s.turn.length === 3) {
      if (s.bust) s.left = s.begin;
      Object.assign(s, { begin: s.left, turn: [], bust: false });
    }
    return;
  }
  const [kx, ky] = [Number(pad.right) - Number(pad.left), Number(pad.down) - Number(pad.up)];
  s.x += kx * 110 * dt;
  s.y += ky * 110 * dt;
  if (pad.tap) {
    s.aiming = true;
    s.clock = 0;
  }
  // The aim is a little above the finger, so the finger does not hide it.
  if (pad.held && s.aiming) [s.x, s.y] = [pad.x, pad.y - 45];
  s.x = clamp(s.x, 20, W - 20);
  s.y = clamp(s.y, 20, 390);
  if ((pad.release && s.aiming) || pad.keys.includes('Space')) {
    const [turn, far] = [random() * Math.PI * 2, Math.sqrt(random()) * spread(s.clock)];
    s.land = [s.x + Math.cos(turn) * far, s.y + Math.sin(turn) * far];
    s.fly = 0.001;
    s.aiming = false;
    s.noise.push('move');
  }
}
