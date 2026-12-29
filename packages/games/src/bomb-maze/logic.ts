import type { Random, SoundName } from '@gp/game-sdk';
import type { Pad } from '../action/action.ts';

export const [COLS, ROWS, CELL] = [11, 13, 36];
export const [W, H] = [COLS * CELL, ROWS * CELL];
export const FUSE = 2;
/** 0 free, 1 wall, 2 crate. */
export interface Walker { x: number; y: number; tx: number; ty: number; dx: number; dy: number }
export interface State { score: number; over: boolean; noise: SoundName[]; stage: number; lives: number; map: number[]; gifts: Map<number, 'bomb' | 'fire' | 'door'>; me: Walker; foes: Walker[]; bombs: { x: number; y: number; left: number }[]; fires: Map<number, number>; max: number; reach: number; safe: number; wait: number; turned: boolean; look: number }
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const id = (x: number, y: number): number => y * COLS + x;
function build(s: State, random: Random): void {
  s.stage++;
  s.map = Array.from({ length: COLS * ROWS }, (_, i) => {
    const [x, y] = [i % COLS, Math.floor(i / COLS)];
    if (!x || !y || x === COLS - 1 || y === ROWS - 1 || (x % 2 === 0 && y % 2 === 0)) return 1;
    return x + y > 3 && random() < 0.42 ? 2 : 0;
  });
  const crates = s.map.flatMap((c, i) => (c === 2 ? [i] : [])).sort(() => random() - 0.5);
  s.gifts = new Map([[crates[0], 'door'], [crates[1], 'bomb'], [crates[2], 'fire']]);
  if (s.stage % 2 === 0) s.gifts.set(crates[3], random() < 0.5 ? 'bomb' : 'fire');
  s.foes = [];
  const free = s.map.flatMap((c, i) => (!c && (i % COLS) + Math.floor(i / COLS) > 8 ? [i] : [])).sort(() => random() - 0.5);
  for (const i of free.slice(0, Math.min(8, 2 + s.stage))) s.foes.push({ x: i % COLS, y: Math.floor(i / COLS), tx: i % COLS, ty: Math.floor(i / COLS), dx: 0, dy: 0 });
  Object.assign(s, { me: { x: 1, y: 1, tx: 1, ty: 1, dx: 0, dy: 0 }, bombs: [], fires: new Map(), safe: 2, wait: 0 });
}
export function make(random: Random): State {
  const s = { score: 0, over: false, noise: [], stage: 0, lives: 3, max: 1, reach: 1, turned: false, look: 0 } as unknown as State;
  build(s, random);
  return s;
}
export const free = (s: State, x: number, y: number): boolean => !s.map[id(x, y)] && !s.bombs.some((b) => b.x === x && b.y === y);
/** Moves one walker towards its next cell. Tells whether it stands in the middle of a cell. */
function walk(w: Walker, far: number): boolean {
  const [dx, dy] = [w.tx - w.x, w.ty - w.y];
  const d = Math.abs(dx) + Math.abs(dy);
  if (d <= far) {
    w.x = w.tx;
    w.y = w.ty;
    return true;
  }
  w.x += Math.sign(dx) * far;
  w.y += Math.sign(dy) * far;
  return false;
}
/** Cells that a bomb reaches. A crate stops the fire and is burnt. */
export function blast(s: State, x: number, y: number): number[] {
  const out = [id(x, y)];
  for (const [dx, dy] of WAYS) for (let k = 1; k <= s.reach; k++) {
    const i = id(x + dx * k, y + dy * k);
    if (s.map[i] === 1) break;
    out.push(i);
    if (s.map[i] === 2) break;
  }
  return out;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return;
    if (!s.lives) s.over = true;
    else if (!s.foes.length) build(s, random);
    else Object.assign(s, { me: { x: 1, y: 1, tx: 1, ty: 1, dx: 0, dy: 0 }, bombs: [], fires: new Map(), safe: 2.5 });
    return;
  }
  s.safe = Math.max(0, s.safe - dt);
  // Direction: arrow keys, or a finger that is dragged that way. A short tap lays a bomb.
  let way = [Number(pad.right) - Number(pad.left), Number(pad.down) - Number(pad.up)];
  if (pad.tap) s.turned = false;
  if (pad.held) {
    const [dx, dy] = [pad.x - pad.x0, pad.y - pad.y0];
    if (Math.hypot(dx, dy) > 16) {
      s.turned = true;
      way = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
      const far = Math.hypot(dx, dy);
      if (far > 46) {
        pad.x0 = pad.x - (dx * 46) / far;
        pad.y0 = pad.y - (dy * 46) / far;
      }
    }
  }
  if (way[0]) way[1] = 0;
  const { me } = s;
  if (walk(me, 3.9 * dt)) {
    if ((way[0] || way[1]) && free(s, me.x + way[0], me.y + way[1])) {
      me.tx = me.x + way[0];
      me.ty = me.y + way[1];
    }
    [me.dx, me.dy] = way;
  } else if (way[0] === -me.dx && way[1] === -me.dy && (way[0] || way[1])) {
    [me.tx, me.ty] = [me.tx - me.dx, me.ty - me.dy];
    [me.dx, me.dy] = way;
  }
  const [cx, cy] = [Math.round(me.x), Math.round(me.y)];
  if ((pad.keys.includes('Space') || pad.keys.includes('Enter') || (pad.release && !s.turned)) && s.bombs.length < s.max && !s.bombs.some((b) => b.x === cx && b.y === cy)) {
    s.bombs.push({ x: cx, y: cy, left: FUSE });
    s.noise.push('tap');
  }
  for (const [i, t] of s.fires) if (t <= dt) s.fires.delete(i);
    else s.fires.set(i, t - dt);
  for (const b of s.bombs) b.left -= dt;
  for (let b = s.bombs.find((v) => v.left <= 0); b; b = s.bombs.find((v) => v.left <= 0)) {
    s.bombs.splice(s.bombs.indexOf(b), 1);
    s.noise.push('hit');
    for (const i of blast(s, b.x, b.y)) {
      s.fires.set(i, 0.45);
      if (s.map[i] === 2) {
        s.map[i] = 0;
        s.score += 10;
      }
      // One bomb sets off the next.
      for (const c of s.bombs) if (id(c.x, c.y) === i) c.left = 0;
    }
  }
  const gift = s.gifts.get(id(cx, cy));
  if (gift && !s.map[id(cx, cy)]) {
    if (gift === 'door') {
      if (!s.foes.length) {
        s.score += 200 + s.stage * 50;
        s.noise.push('win');
        s.wait = 0.9;
        return;
      }
    } else {
      s.gifts.delete(id(cx, cy));
      if (gift === 'bomb') s.max = Math.min(4, s.max + 1);
      else s.reach = Math.min(5, s.reach + 1);
      s.score += 50;
      s.noise.push('bonus');
    }
  }
  const pace = Math.min(2.6, 1.35 + s.stage * 0.13);
  for (const f of s.foes) if (walk(f, pace * dt)) {
    const ways = WAYS.filter(([dx, dy]) => free(s, f.x + dx, f.y + dy) && !s.fires.has(id(f.x + dx, f.y + dy)));
    const on = ways.find(([dx, dy]) => dx === f.dx && dy === f.dy);
    const next = on && random() < 0.72 ? on : ways[Math.floor(random() * ways.length)];
    [f.dx, f.dy] = next ?? [0, 0];
    f.tx = f.x + f.dx;
    f.ty = f.y + f.dy;
  }
  const before = s.foes.length;
  s.foes = s.foes.filter((f) => !s.fires.has(id(Math.round(f.x), Math.round(f.y))));
  if (s.foes.length < before) {
    s.score += 100 * (before - s.foes.length);
    s.noise.push('score');
  }
  if (!s.safe && (s.fires.has(id(cx, cy)) || s.foes.some((f) => Math.hypot(f.x - me.x, f.y - me.y) < 0.62))) {
    s.lives--;
    s.wait = 1;
    s.noise.push('bad');
    // With the last foe gone at the same moment the stage still goes on.
    if (!s.foes.length && s.lives) Object.assign(s, { me: { x: 1, y: 1, tx: 1, ty: 1, dx: 0, dy: 0 }, bombs: [], fires: new Map(), safe: 2.5, wait: 0 });
  }
}
