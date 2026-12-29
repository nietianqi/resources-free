import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Level, type Pad } from '../action/action.ts';

export const [W, H, GOAL] = [360, 540, 7];
export const [PAD, BALL, EDGE] = [78, 9, 34];
/** How fast the computer moves, and how far off it aims. */
export const SKILL: Record<Level, { speed: number; miss: number }> = { easy: { speed: 150, miss: 46 }, medium: { speed: 225, miss: 36 }, hard: { speed: 320, miss: 29 } };
export interface State { score: number; over: boolean; won?: boolean; noise: SoundName[]; level: Level; me: number; foe: number; goals: [number, number]; x: number; y: number; vx: number; vy: number; wait: number; aim: number; rally: number; trail: [number, number][] }
function serve(s: State, down: boolean, random: Random): void {
  Object.assign(s, { x: W / 2, y: H / 2, vx: (random() - 0.5) * 160, vy: down ? 235 : -235, wait: 0.9, rally: 0, trail: [], aim: 0 });
}
export function make(random: Random, level: Level): State {
  const s: State = { score: 0, over: false, noise: [], level, me: W / 2, foe: W / 2, goals: [0, 0], x: 0, y: 0, vx: 0, vy: 0, wait: 0, aim: 0, rally: 0, trail: [] };
  serve(s, true, random);
  return s;
}
/** Where the ball will cross a line, with the side walls taken into account. */
export function meets(s: State, y: number): number {
  const room = W - 2 * BALL;
  const far = s.x - BALL + s.vx * ((y - s.y) / s.vy);
  const folded = ((far % (2 * room)) + 2 * room) % (2 * room);
  return BALL + (folded > room ? 2 * room - folded : folded);
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  const keys = Number(pad.right) - Number(pad.left);
  if (keys) s.me += keys * 430 * dt;
  else if (pad.held || pad.x) s.me += clamp(pad.x - s.me, -900 * dt, 900 * dt);
  if (keys) pad.x = 0;
  s.me = clamp(s.me, PAD / 2, W - PAD / 2);
  const { speed } = SKILL[s.level];
  const goal = s.vy < 0 && !s.wait ? meets(s, EDGE + 14) + s.aim : W / 2;
  s.foe = clamp(s.foe + clamp(goal - s.foe, -speed * dt, speed * dt), PAD / 2, W - PAD / 2);
  if (s.wait > 0) {
    s.wait = Math.max(0, s.wait - dt);
    return;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.trail.push([s.x, s.y]);
  if (s.trail.length > 16) s.trail.shift();
  if (s.x < BALL || s.x > W - BALL) {
    s.x = clamp(s.x, BALL, W - BALL);
    s.vx = -s.vx;
    s.noise.push('move');
  }
  for (const mine of [true, false]) {
    const line = mine ? H - EDGE - 6 - BALL : EDGE + 6 + BALL;
    const at = mine ? s.me : s.foe;
    const past = mine ? s.y - line : line - s.y;
    if ((mine ? s.vy > 0 : s.vy < 0) && past >= 0 && past < 16 && Math.abs(s.x - at) < PAD / 2 + BALL * 0.7) {
      s.rally++;
      const angle = clamp((s.x - at) / (PAD / 2), -1, 1) * 1.02;
      const pace = Math.min(720, 300 + s.rally * 26);
      s.vx = Math.sin(angle) * pace;
      s.vy = Math.cos(angle) * pace * (mine ? -1 : 1);
      s.y = line;
      s.noise.push('tap');
      if (mine) s.aim = (random() * 2 - 1) * SKILL[s.level].miss * (0.75 + s.rally * 0.035);
    }
  }
  if (s.y > -20 && s.y < H + 20) return;
  const mine = s.y < 0;
  s.goals[mine ? 0 : 1]++;
  s.noise.push(mine ? 'bonus' : 'bad');
  if (s.goals[mine ? 0 : 1] >= GOAL) Object.assign(s, { over: true, won: mine });
  else serve(s, !mine, random);
}
