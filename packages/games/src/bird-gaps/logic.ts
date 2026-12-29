import type { Random, SoundName } from '@gp/game-sdk';
import { pressed, type Pad } from '../action/action.ts';

export const [W, H, FLOOR] = [360, 560, 510];
export const [BIRD, WIDTH, APART] = [100, 58, 215];
export interface Gate { x: number; y: number; gap: number; swing: number; age: number; passed: boolean }
export interface State { score: number; over: boolean; noise: SoundName[]; y: number; vy: number; gates: Gate[]; made: number; way: number }
export const speed = (score: number): number => Math.min(205, 128 + score * 1.9);
/** The middle of the opening. From the 16th gate on some of them move up and down. */
export const middle = (g: Gate): number => g.y + Math.sin(g.age * 1.7) * g.swing;
function gate(made: number, x: number, random: Random, last = 250): Gate {
  const gap = Math.max(122, 178 - made * 1.6);
  const swing = made >= 15 && random() < 0.4 ? 34 : 0;
  const room = gap / 2 + 44 + swing;
  // Two openings in a row are never further apart than a bird can climb or drop.
  const [low, high] = [Math.max(room, last - 135), Math.min(FLOOR - room, last + 135)];
  return { x, y: low + random() * (high - low), gap, swing, age: random() * 4, passed: false };
}
export function make(random: Random): State {
  const s: State = { score: 0, over: false, noise: [], y: 250, vy: 0, gates: [], made: 0, way: 0 };
  for (let i = 0; i < 3; i++) s.gates.push(gate(s.made++, 430 + i * APART, random, s.gates.at(-1)?.y));
  return s;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (pressed(pad)) {
    s.vy = -375;
    s.noise.push('move');
  }
  s.vy = Math.min(560, s.vy + 1180 * dt);
  s.y = Math.max(14, s.y + s.vy * dt);
  const go = speed(s.score) * dt;
  s.way += go;
  for (const g of s.gates) {
    g.x -= go;
    g.age += dt;
    if (!g.passed && g.x + WIDTH < BIRD) {
      g.passed = true;
      s.score++;
      s.noise.push(s.score % 10 ? 'score' : 'bonus');
    }
    const [dx, half] = [BIRD - Math.min(g.x + WIDTH, Math.max(g.x, BIRD)), g.gap / 2];
    const y = middle(g);
    const edge = s.y < y ? Math.max(0, s.y - (y - half)) : Math.max(0, y + half - s.y);
    if (Math.hypot(dx, edge) < 13) s.over = true;
  }
  if (s.gates[0].x < -WIDTH) {
    s.gates.shift();
    s.gates.push(gate(s.made++, s.gates.at(-1)!.x + APART, random, s.gates.at(-1)!.y));
  }
  if (s.y > FLOOR - 13) s.over = true;
}
