import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Pad } from '../action/action.ts';

export const [W, H, RIM, HALF] = [380, 560, 478, 44];
/** Kinds 0 to 10 are fruit, 20 is a golden one, 30 a wasp nest that must not be caught. */
export interface Drop { x: number; y: number; vy: number; kind: number; turn: number; sway: number }
export interface State { score: number; over: boolean; noise: SoundName[]; lives: number; x: number; drops: Drop[]; next: number; run: number; caught: number; age: number; pops: { x: number; y: number; text: string; age: number }[]; stung: number }
export const make = (): State => ({ score: 0, over: false, noise: [], lives: 3, x: W / 2, drops: [], next: 0.5, run: 0, caught: 0, age: 0, pops: [], stung: 0 });
export const times = (run: number): number => Math.min(5, 1 + Math.floor(run / 10));
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  s.age += dt;
  s.stung = Math.max(0, s.stung - dt);
  const keys = Number(pad.right) - Number(pad.left);
  if (keys) s.x += keys * 420 * dt;
  else if (pad.held) s.x += clamp(pad.x - s.x, -620 * dt, 620 * dt);
  s.x = clamp(s.x, HALF, W - HALF);
  s.next -= dt;
  if (s.next <= 0) {
    const hard = Math.min(1, s.age / 110);
    s.next = 1.05 - 0.6 * hard + random() * 0.25;
    const roll = random();
    const kind = roll < 0.05 ? 20 : roll < 0.17 + hard * 0.13 && s.age > 8 ? 30 : Math.floor(random() * 11);
    const last = s.drops.at(-1);
    // Fruit that comes right after another one lands within reach of the basket.
    const x = clamp(last ? last.x + (random() * 2 - 1) * 250 : 40 + random() * (W - 80), 30, W - 30);
    s.drops.push({ x, y: 60, vy: 135 + 165 * hard + random() * 30 + (kind === 20 ? 50 : 0), kind, turn: random() * 6, sway: kind === 30 ? 22 : 0 });
  }
  for (const p of s.pops) p.age += dt;
  s.pops = s.pops.filter((p) => p.age < 0.7);
  for (const d of s.drops) {
    const before = d.y;
    d.y += d.vy * dt;
    d.turn += dt;
    const x = d.x + Math.sin(d.turn * 2) * d.sway;
    if (before < RIM && d.y >= RIM && Math.abs(x - s.x) < HALF + 4) {
      d.y = H + 99;
      if (d.kind === 30) {
        s.lives--;
        s.run = 0;
        s.stung = 0.6;
        s.noise.push('bad');
        s.pops.push({ x, y: RIM - 26, text: '✕', age: 0 });
      } else {
        s.run++;
        s.caught++;
        const n = (d.kind === 20 ? 10 : 1) * times(s.run);
        s.score += n;
        s.noise.push(d.kind === 20 || s.run % 10 === 0 ? 'bonus' : 'score');
        s.pops.push({ x, y: RIM - 26, text: `+${n}`, age: 0 });
      }
    } else if (d.y > H - 24 && d.y < H + 50) {
      d.y = H + 99;
      if (d.kind < 20) {
        s.lives--;
        s.run = 0;
        s.noise.push('bad');
        s.pops.push({ x, y: H - 50, text: '✕', age: 0 });
      }
    }
  }
  s.drops = s.drops.filter((d) => d.y < H + 50);
  if (s.lives <= 0) s.over = true;
}
