import type { Random, SoundName } from '@gp/game-sdk';
import type { Pad } from '../action/action.ts';

export const [W, H, R] = [420, 560, 29];
export interface Fruit { x: number; y: number; vx: number; vy: number; kind: number; turn: number; spin: number; cut: number; way: number }
/** A kind of 99 is a bomb. */
export const BOMB = 99;
export interface State { score: number; over: boolean; noise: SoundName[]; lives: number; list: Fruit[]; next: number; age: number; blade: { x: number; y: number; age: number }[]; combo: number; comboAt: number; pops: { x: number; y: number; text: string; age: number }[]; drops: { x: number; y: number; vx: number; vy: number; kind: number; age: number }[]; boom: number }
export const make = (): State => ({ score: 0, over: false, noise: [], lives: 3, list: [], next: 0.4, age: 0, blade: [], combo: 0, comboAt: 0, pops: [], drops: [], boom: 0 });
/** Distance from a point to the way between two others. */
export function near(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
function settle(s: State): void {
  if (s.combo >= 3) {
    s.score += s.combo;
    const last = s.pops.at(-1);
    s.pops.push({ x: last?.x ?? W / 2, y: (last?.y ?? H / 2) - 34, text: `+${s.combo}!`, age: -0.3 });
    s.noise.push('bonus');
  }
  s.combo = 0;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.boom > 0) {
    s.boom -= dt;
    if (s.boom <= 0) s.over = true;
    return;
  }
  s.age += dt;
  s.next -= dt;
  const hard = Math.min(1, s.age / 90);
  if (s.next <= 0) {
    const n = 1 + Math.floor(random() * (1.6 + 3 * hard));
    s.next = 1.7 - 0.55 * hard + n * 0.12;
    for (let i = 0; i < n; i++) {
      const x = 55 + random() * (W - 110);
      const bomb = s.age > 7 && random() < 0.1 + 0.1 * hard;
      s.list.push({ x, y: H + 35 + i * 34, vx: ((W / 2 - x) / 190) * (35 + random() * 55), vy: -(700 + random() * 130), kind: bomb ? BOMB : Math.floor(random() * 11), turn: random() * 6, spin: random() * 5 - 2.5, cut: 0, way: 0 });
    }
  }
  for (const b of s.blade) b.age += dt;
  s.blade = s.blade.filter((b) => b.age < 0.13);
  if (pad.tap) s.blade = [];
  if (pad.held) {
    const last = s.blade.at(-1);
    if (!last || last.x !== pad.x || last.y !== pad.y) s.blade.push({ x: pad.x, y: pad.y, age: 0 });
    if (last && Math.hypot(pad.x - last.x, pad.y - last.y) > 3) for (const f of s.list) if (!f.cut && near(f.x, f.y, last.x, last.y, pad.x, pad.y) < R) {
      f.cut = 0.001;
      f.way = Math.atan2(pad.y - last.y, pad.x - last.x);
      if (f.kind === BOMB) {
        s.boom = 0.9;
        s.noise.push('lose');
        return;
      }
      s.score++;
      s.combo++;
      s.comboAt = s.age;
      s.noise.push('score');
      s.pops.push({ x: f.x, y: f.y, text: '+1', age: 0 });
      for (let i = 0; i < 9; i++) s.drops.push({ x: f.x, y: f.y, vx: random() * 340 - 170, vy: random() * 300 - 210, kind: f.kind, age: 0 });
    }
  }
  if (s.combo && s.age - s.comboAt > 0.3) settle(s);
  for (const f of s.list) {
    f.vy += 640 * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.turn += f.spin * dt;
    if (f.cut) f.cut += dt;
    if (f.y > H + 50 && f.vy > 0) {
      if (!f.cut && f.kind !== BOMB) {
        s.lives--;
        s.noise.push('bad');
        s.pops.push({ x: Math.max(30, Math.min(W - 30, f.x)), y: H - 30, text: '✕', age: 0 });
        if (!s.lives) s.over = true;
      }
      f.kind = -1;
    }
  }
  s.list = s.list.filter((f) => f.kind >= 0);
  for (const p of s.pops) p.age += dt;
  s.pops = s.pops.filter((p) => p.age < 0.7);
  for (const d of s.drops) {
    d.age += dt;
    d.vy += 700 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
  }
  s.drops = s.drops.filter((d) => d.age < 0.55);
}
