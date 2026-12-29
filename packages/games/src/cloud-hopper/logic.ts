import type { Random, SoundName } from '@gp/game-sdk';
import type { Pad } from '../action/action.ts';

export const [W, H, JUMP, GRAVITY] = [360, 580, 590, 1000];
export interface Step { x: number; y: number; w: number; kind: 'still' | 'move' | 'weak'; from: number; spring: boolean; gone: number }
export interface State { score: number; over: boolean; noise: SoundName[]; x: number; y: number; vx: number; vy: number; top: number; steps: Step[]; stars: { x: number; y: number; got: boolean }[]; age: number; bonus: number; goal: number | null; crows: { x: number; y: number; from: number }[] }
/** Higher y is higher up here. */
function grow(s: State, random: Random): void {
  while (s.steps.at(-1)!.y < s.top + H + 200) {
    const last = s.steps.at(-1)!;
    const hard = Math.min(1, last.y / 16000);
    const y = last.y + 52 + random() * (34 + 62 * hard);
    const w = 74 - 22 * hard;
    const roll = random();
    const x = w / 2 + random() * (W - w);
    const main: Step = { x, y, w, from: x, kind: roll < 0.12 + 0.35 * hard ? 'move' : 'still', spring: random() < 0.07, gone: 0 };
    // Weak clouds are always extra ones: there is a firm step at the same height.
    if (random() < 0.18 + 0.2 * hard && y > 600) {
      const weak = (x + W / 2) % W;
      s.steps.push({ x: Math.max(w / 2, Math.min(W - w / 2, weak)), y: y - 14, w, from: weak, kind: 'weak', spring: false, gone: 0 });
    }
    if (y > 2500 && random() < 0.05 + 0.05 * hard) s.crows.push({ x: 0, y: y + 34, from: random() * 6 });
    else if (random() < 0.16) s.stars.push({ x: 30 + random() * (W - 60), y: y + 46, got: false });
    s.steps.push(main);
  }
}
export function make(random: Random): State {
  const s: State = { score: 0, over: false, noise: [], x: W / 2, y: 40, vx: 0, vy: JUMP, top: 0, steps: [{ x: W / 2, y: 10, w: W, from: W / 2, kind: 'still', spring: false, gone: 0 }], stars: [], age: 0, bonus: 0, goal: null, crows: [] };
  grow(s, random);
  return s;
}
export const crowX = (s: State, c: { from: number }): number => W / 2 + Math.sin(s.age * 0.9 + c.from) * 140;
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  s.age += dt;
  const keys = Number(pad.right) - Number(pad.left);
  if (keys) s.goal = null;
  else if (pad.held) s.goal = pad.x;
  const want = keys ? keys * 330 : s.goal !== null && pad.held ? Math.max(-430, Math.min(430, (s.goal - s.x) * 9)) : 0;
  s.vx += (want - s.vx) * Math.min(1, 11 * dt);
  s.x += s.vx * dt;
  if (s.x < -14) s.x = W + 14;
  if (s.x > W + 14) s.x = -14;
  const before = s.y;
  s.vy -= GRAVITY * dt;
  s.y += s.vy * dt;
  for (const p of s.steps) {
    if (p.kind === 'move') p.x = W / 2 + Math.sin(s.age * 1.1 + p.from) * (W / 2 - p.w / 2);
    if (p.gone) p.gone += dt;
    else if (s.vy < 0 && before - 17 >= p.y && s.y - 17 < p.y && Math.abs(s.x - p.x) < p.w / 2 + 9) {
      if (p.kind === 'weak') {
        p.gone = 0.01;
        s.noise.push('bad');
      } else {
        s.y = p.y + 17;
        s.vy = p.spring ? JUMP * 1.65 : JUMP;
        s.noise.push(p.spring ? 'bonus' : 'move');
        break;
      }
    }
  }
  for (const star of s.stars) if (!star.got && Math.hypot(star.x - s.x, star.y - s.y) < 30) {
    star.got = true;
    s.bonus += 25;
    s.noise.push('score');
  }
  s.top = Math.max(s.top, s.y - 300);
  s.score = Math.floor((s.top / 10)) + s.bonus;
  // Landing on a crow is a jump, bumping into it from below ends the climb.
  for (const c of s.crows) if (Math.abs(crowX(s, c) - s.x) < 27 && Math.abs(c.y - s.y) < 24) {
    if (s.vy < 0 && s.y > c.y + 4) {
      s.vy = JUMP * 1.1;
      s.bonus += 50;
      c.y = -999;
      s.noise.push('bonus');
    } else if (s.vy < JUMP * 1.05) s.over = true;
  }
  s.steps = s.steps.filter((p) => p.y > s.top - 40);
  s.stars = s.stars.filter((p) => p.y > s.top - 40);
  s.crows = s.crows.filter((p) => p.y > s.top - 40);
  if (!s.steps.length) s.steps.push({ x: W / 2, y: s.top, w: 70, from: 0, kind: 'still', spring: false, gone: 0 });
  grow(s, random);
  if (s.y < s.top - 20) s.over = true;
}
