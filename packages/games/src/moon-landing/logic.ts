import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Pad } from '../action/action.ts';

export const [W, H] = [440, 560];
export interface Base { from: number; to: number; y: number; times: number }
export interface State { score: number; over: boolean; noise: SoundName[]; level: number; ships: number; fuel: number; x: number; y: number; vx: number; vy: number; a: number; push: boolean; ground: [number, number][]; bases: Base[]; wait: number; result: '' | 'down' | 'crash'; gain: number }
export const SAFE = { down: 62, side: 34, lean: 0.24 };
export const gravity = (level: number): number => Math.min(62, 32 + level * 3.5);
function place(s: State, random: Random): void {
  // Two or three flat places. The narrow ones are worth more.
  const wide = Math.max(38, 78 - s.level * 4);
  const spots = [0, 1, 2].slice(0, s.level < 2 ? 2 : 3).sort(() => random() - 0.5);
  const third = W / spots.length;
  s.bases = spots.map((kind, i) => {
    const size = wide * [1, 0.74, 0.56][kind];
    const from = third * i + 14 + random() * (third - size - 28);
    return { from, to: from + size, y: 400 + random() * 105, times: [1, 2, 4][kind] };
  });
  s.ground = [[0, 380 + random() * 90]];
  let x = 0;
  for (const b of s.bases) {
    while (b.from - x > 44) {
      x += 20 + random() * 16;
      s.ground.push([x, 365 + random() * 135]);
    }
    s.ground.push([b.from, b.y], [b.to, b.y]);
    x = b.to;
  }
  while (W - x > 44) {
    x += 20 + random() * 16;
    s.ground.push([x, 365 + random() * 135]);
  }
  s.ground.push([W, 380 + random() * 90]);
  Object.assign(s, { x: 60 + random() * (W - 120), y: 60, vx: (random() - 0.5) * 70, vy: 0, a: 0, push: false, wait: 0, result: '' });
}
export function make(random: Random): State {
  const s = { score: 0, over: false, noise: [], level: 1, ships: 3, fuel: 100, ground: [], bases: [], gain: 0 } as unknown as State;
  place(s, random);
  return s;
}
export function floor(ground: [number, number][], x: number): number {
  const i = Math.max(1, ground.findIndex(([gx]) => gx >= x));
  const [[ax, ay], [bx, by]] = [ground[i - 1], ground[i] ?? ground[i - 1]];
  return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return;
    if (!s.ships) s.over = true;
    else {
      if (s.result === 'down') {
        s.level++;
        s.fuel = Math.min(100, s.fuel + 45);
      } else s.fuel = Math.max(s.fuel, 60);
      place(s, random);
    }
    return;
  }
  const keys = Number(pad.right) - Number(pad.left);
  // With a finger the ship leans towards it and burns while the finger is down.
  const goal = pad.held ? clamp((pad.x - s.x) / 110, -1, 1) * 0.75 : 0;
  s.a = keys ? clamp(s.a + keys * 2.2 * dt, -1.2, 1.2) : pad.held ? s.a + clamp(goal - s.a, -2.6 * dt, 2.6 * dt) : pad.up ? s.a : s.a + clamp(-s.a, -1.6 * dt, 1.6 * dt);
  s.push = (pad.up || pad.fire || pad.held) && s.fuel > 0;
  s.vy += gravity(s.level) * dt;
  if (s.push) {
    s.vx += Math.sin(s.a) * 118 * dt;
    s.vy -= Math.cos(s.a) * 118 * dt;
    s.fuel = Math.max(0, s.fuel - 9 * dt);
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.x < 14 || s.x > W - 14) {
    s.x = clamp(s.x, 14, W - 14);
    s.vx *= -0.3;
  }
  if (s.y < 16) {
    s.y = 16;
    s.vy = Math.max(0, s.vy);
  }
  const feet = s.y + 15;
  const touch = Math.min(floor(s.ground, s.x), floor(s.ground, clamp(s.x - 11, 0, W)), floor(s.ground, clamp(s.x + 11, 0, W)));
  if (feet < touch) return;
  const base = s.bases.find((b) => s.x - 9 >= b.from && s.x + 9 <= b.to);
  s.wait = 1.3;
  s.push = false;
  if (base && s.vy <= SAFE.down && Math.abs(s.vx) <= SAFE.side && Math.abs(s.a) <= SAFE.lean) {
    s.result = 'down';
    s.y = base.y - 15;
    s.a = 0;
    s.gain = (100 + Math.round(s.fuel)) * base.times;
    s.score += s.gain;
    s.noise.push('bonus');
  } else {
    s.result = 'crash';
    s.ships--;
    s.noise.push('bad');
  }
}
