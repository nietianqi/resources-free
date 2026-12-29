import type { Random, SoundName } from '@gp/game-sdk';
import { clamp, type Level, type Pad } from '../action/action.ts';

export const [W, H, R, HX, HY, HOUSE, HOG, START] = [320, 640, 12, 160, 130, 84, 330, 590];
export const [STONES, ENDS, SLOW] = [4, 3, 62];
/** Spread of the computer: to the side and in length. */
export const SKILL: Record<Level, [number, number]> = { easy: [0.05, 0.09], medium: [0.028, 0.05], hard: [0.013, 0.025] };
export interface Stone { x: number; y: number; vx: number; vy: number; side: 0 | 1 }
export interface State { score: number; over: boolean; won?: boolean; noise: SoundName[]; level: Level; end: number; points: [number, number]; stones: Stone[]; shot: number; first: 0 | 1; curl: number; aim: number; power: number; mode: 'aim' | 'run' | 'count'; think: number; wait: number; keys: boolean; gain: [number, number]; brush: number; energy: number }
export const turnOf = (s: State): 0 | 1 => ((s.shot + s.first) % 2) as 0 | 1;
function end(s: State): void {
  Object.assign(s, { end: s.end + 1, stones: [], shot: 0, gain: [0, 0] });
  ready(s);
}
function ready(s: State): void {
  Object.assign(s, { mode: 'aim', aim: 0, power: 0, think: 0.8, curl: s.shot % 4 < 2 ? 1 : -1, energy: 1, brush: 0 });
}
export function make(random: Random, level: Level): State {
  const s = { score: 0, over: false, noise: [], level, end: 0, points: [0, 0], first: random() < 0.5 ? 0 : 1, wait: 0, keys: false } as unknown as State;
  end(s);
  return s;
}
/** Speed that lets a stone stop after a distance. */
export const speed = (far: number): number => Math.sqrt(2 * SLOW * far);
export const [LEAST, MOST] = [speed(200), speed(740)];
export const powerFor = (v: number): number => clamp((v - LEAST) / (MOST - LEAST), 0, 1);
/** Moves all stones once. Tells whether something still slides. */
export function slide(list: Stone[], dt: number, curl: number, brush: number, noise?: SoundName[]): boolean {
  let moving = false;
  list.forEach((a, i) => {
    const v = Math.hypot(a.vx, a.vy);
    if (!v) return;
    const last = i === list.length - 1;
    const now = v - SLOW * (last ? 1 - 0.28 * brush : 1) * dt;
    if (now <= 0) a.vx = a.vy = 0;
    else {
      // The slower a stone gets, the more it curls.
      const bend = last && a.vy < 0 ? curl * (1 - 0.6 * brush) * (9 / (v + 40)) * dt : 0;
      const turn = Math.atan2(a.vy, a.vx) + bend;
      a.vx = Math.cos(turn) * now;
      a.vy = Math.sin(turn) * now;
      moving = true;
    }
    a.x += a.vx * dt;
    a.y += a.vy * dt;
  });
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const [a, b] = [list[i], list[j]];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const d = Math.hypot(dx, dy) || 0.01;
    if (d >= 2 * R) continue;
    const [nx, ny] = [dx / d, dy / d];
    const push = (2 * R - d) / 2;
    a.x -= nx * push;
    a.y -= ny * push;
    b.x += nx * push;
    b.y += ny * push;
    const into = ((a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 0.96;
    if (into <= 0) continue;
    a.vx -= into * nx;
    a.vy -= into * ny;
    b.vx += into * nx;
    b.vy += into * ny;
    noise?.push('hit');
  }
  return moving;
}
const off = (a: Stone) => a.x < 26 || a.x > W - 26 || a.y < HY - HOUSE - 26;
const dist = (a: Stone) => Math.hypot(a.x - HX, a.y - HY);
/** One point for each stone that is closer to the middle than the best stone of the other side. */
export function count(stones: Stone[]): [number, number] {
  const list = stones.filter((a) => dist(a) < HOUSE + R).sort((a, b) => dist(a) - dist(b));
  if (!list.length) return [0, 0];
  const n = list.findIndex((a) => a.side !== list[0].side);
  const won = n < 0 ? list.length : n;
  return list[0].side ? [0, won] : [won, 0];
}
/** Tries many shots without the spread and takes the one with the best result. */
export function plan(s: State, side: 0 | 1, fine = 1): { aim: number; power: number } {
  let [best, out] = [-1e9, { aim: 0, power: 0.7 }];
  const other = side ? 0 : 1;
  for (let i = -5 * fine; i <= 5 * fine; i++) for (let j = 0; j <= 7; j++) {
    const [aim, power] = [(i / (5 * fine)) * 0.13, 0.5 + j * 0.055 + (j === 7 ? 0.12 : 0)];
    const list = s.stones.map((a) => ({ ...a }));
    const v = LEAST + (MOST - LEAST) * power;
    list.push({ x: HX, y: START, vx: Math.sin(aim) * v, vy: -Math.cos(aim) * v, side });
    for (let k = 0; k < 500 && slide(list, 1 / 40, s.curl, 0); k++);
    const on = list.filter((a) => !off(a) && a.y < HOG);
    const points = count(on);
    const value = (points[side] - points[other]) * 100 - Math.min(...on.filter((a) => a.side === side).map(dist), 200) + Math.min(...on.filter((a) => a.side === other).map(dist), 200) * 0.3;
    if (value > best) [best, out] = [value, { aim, power }];
  }
  return out;
}
function throwStone(s: State, aim: number, power: number): void {
  const v = LEAST + (MOST - LEAST) * power;
  s.stones.push({ x: HX, y: START, vx: Math.sin(aim) * v, vy: -Math.cos(aim) * v, side: turnOf(s) });
  s.mode = 'run';
  s.noise.push('move');
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.mode === 'count') {
    s.wait -= dt;
    if (s.wait > 0) return;
    if (s.end >= ENDS && s.points[0] !== s.points[1]) Object.assign(s, { over: true, won: s.points[0] > s.points[1] });
    else end(s);
    return;
  }
  if (s.mode === 'run') {
    const mine = turnOf(s) === 0;
    // Quick strokes of the finger, or a held key, sweep the ice in front of the own stone.
    const sweep = mine && s.energy > 0 && (pad.fire || pad.up || pad.held);
    s.brush = sweep ? 1 : 0;
    if (sweep) s.energy = Math.max(0, s.energy - dt / 2.6);
    const moving = slide(s.stones, dt, s.curl, s.brush, s.noise);
    s.stones = s.stones.filter((a) => !off(a));
    if (moving) return;
    s.stones = s.stones.filter((a) => a.y < HOG);
    s.shot++;
    if (s.shot < STONES * 2) return ready(s);
    s.gain = count(s.stones);
    s.points = [s.points[0] + s.gain[0], s.points[1] + s.gain[1]];
    // Who scored throws first in the next end.
    if (s.gain[0]) s.first = 0;
    else if (s.gain[1]) s.first = 1;
    s.noise.push(s.gain[0] ? 'bonus' : s.gain[1] ? 'bad' : 'tap');
    Object.assign(s, { mode: 'count', wait: 2 });
    return;
  }
  if (turnOf(s)) {
    s.think -= dt;
    if (s.think > 0) return;
    const { aim, power } = plan(s, 1);
    const [side, long] = SKILL[s.level];
    const spread = () => random() + random() - 1;
    throwStone(s, aim + spread() * side, clamp(power + spread() * long * 1.6, 0, 1));
    return;
  }
  const [turn, more] = [Number(pad.right) - Number(pad.left), Number(pad.up) - Number(pad.down)];
  if (turn || more) {
    if (!s.keys && !s.power) s.power = 0.6;
    s.keys = true;
    s.aim = clamp(s.aim + turn * 0.09 * dt, -0.2, 0.2);
    s.power = clamp(s.power + more * 0.28 * dt, 0, 1);
  }
  if (pad.held) {
    const [dx, dy] = [pad.x0 - pad.x, pad.y - pad.y0];
    s.keys = false;
    s.power = clamp((dy - 12) / 150, 0, 1);
    s.aim = clamp(dx / 420, -0.2, 0.2);
  }
  if ((pad.release && s.power > 0.02 && !s.keys) || (s.keys && pad.keys.includes('Space'))) throwStone(s, s.aim, s.power);
}
