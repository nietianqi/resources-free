import type { Random, SoundName } from '@gp/game-sdk';
import type { Pad } from '../action/action.ts';

export const [COLS, ROWS, CELL] = [24, 30, 15];
export const [W, H, GOAL, R] = [COLS * CELL, ROWS * CELL, 0.75, 8];
export interface Wall { x: number; y: number; dx: number; dy: number; cells: number[]; at: number; done: boolean }
export interface State { score: number; over: boolean; noise: SoundName[]; stage: number; lives: number; cells: number[]; balls: { x: number; y: number; vx: number; vy: number }[]; walls: Wall[]; flat: boolean; cx: number; cy: number; part: number; wait: number; hurt: number; used: number; repeat: number }
const id = (x: number, y: number) => y * COLS + x;
function open(s: State, random: Random): void {
  s.stage++;
  s.cells = Array(COLS * ROWS).fill(0);
  s.balls = Array.from({ length: Math.min(9, s.stage + 1) }, () => {
    const turn = Math.PI / 4 + (Math.floor(random() * 4) * Math.PI) / 2 + (random() - 0.5) * 0.7;
    const v = 118 + s.stage * 7;
    return { x: 40 + random() * (W - 80), y: 40 + random() * (H - 80), vx: Math.cos(turn) * v, vy: Math.sin(turn) * v };
  });
  s.lives = Math.min(5, s.stage === 1 ? 3 : s.lives + 1);
  Object.assign(s, { walls: [], part: 0, wait: 0, hurt: 0, used: 0 });
}
export function make(random: Random): State {
  const s = { score: 0, over: false, noise: [], stage: 0, flat: false, cx: 12, cy: 15, repeat: 0 } as unknown as State;
  open(s, random);
  return s;
}
/** Every area without a ball turns into land. */
export function fill(cells: number[], balls: { x: number; y: number }[]): number[] {
  const seen = new Set<number>();
  const list = balls.map((b) => id(Math.max(0, Math.min(COLS - 1, Math.floor(b.x / CELL))), Math.max(0, Math.min(ROWS - 1, Math.floor(b.y / CELL)))));
  while (list.length) {
    const i = list.pop()!;
    if (seen.has(i) || cells[i]) continue;
    seen.add(i);
    if (i % COLS) list.push(i - 1);
    if (i % COLS < COLS - 1) list.push(i + 1);
    if (i >= COLS) list.push(i - COLS);
    if (i < COLS * (ROWS - 1)) list.push(i + COLS);
  }
  return cells.map((c, i) => (c || !seen.has(i) ? 1 : 0));
}
export function build(s: State, x: number, y: number, flat: boolean): boolean {
  if (s.walls.length || s.cells[id(x, y)] || x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
  for (const k of [-1, 1]) s.walls.push({ x, y, dx: flat ? k : 0, dy: flat ? 0 : k, cells: k < 0 ? [id(x, y)] : [], at: 0, done: false });
  s.used++;
  s.noise.push('move');
  return true;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  s.hurt = Math.max(0, s.hurt - dt);
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait <= 0) open(s, random);
    return;
  }
  // Keys move a marker, space builds, enter turns the direction.
  const [kx, ky] = [Number(pad.right) - Number(pad.left), Number(pad.down) - Number(pad.up)];
  if (!kx && !ky) s.repeat = 0;
  else if (s.repeat <= 0) {
    s.cx = Math.max(0, Math.min(COLS - 1, s.cx + kx));
    s.cy = Math.max(0, Math.min(ROWS - 1, s.cy + ky));
    s.repeat = s.repeat === 0 ? 0.2 : 0.05;
  } else s.repeat = s.repeat - dt || -1;
  if (pad.keys.includes('Enter')) s.flat = !s.flat;
  if (pad.keys.includes('Space')) build(s, s.cx, s.cy, s.flat);
  // A stroke with the finger: its direction is the direction of the wall, and it starts where the finger came down.
  if (pad.release) {
    const [dx, dy] = [Math.abs(pad.x - pad.x0), Math.abs(pad.y - pad.y0)];
    if (Math.max(dx, dy) > 14) {
      s.flat = dx > dy;
      [s.cx, s.cy] = [Math.floor(pad.x0 / CELL), Math.floor(pad.y0 / CELL)].map((v, i) => Math.max(0, Math.min((i ? ROWS : COLS) - 1, v))) as [number, number];
      build(s, s.cx, s.cy, s.flat);
    }
  }
  const solid = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || !!s.cells[id(Math.floor(x / CELL), Math.floor(y / CELL))];
  for (const b of s.balls) {
    const [nx, ny] = [b.x + b.vx * dt, b.y + b.vy * dt];
    if (solid(nx + Math.sign(b.vx) * R, b.y)) b.vx = -b.vx;
    else b.x = nx;
    if (solid(b.x, ny + Math.sign(b.vy) * R)) b.vy = -b.vy;
    else b.y = ny;
  }
  for (const w of s.walls) {
    if (w.done) continue;
    w.at += dt * 26;
    while (w.at >= 1 && !w.done) {
      w.at--;
      const n = w.cells.length + (w.dx + w.dy > 0 ? 1 : 0);
      const [x, y] = [w.x + w.dx * n, w.y + w.dy * n];
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS || s.cells[id(x, y)]) w.done = true;
      else w.cells.push(id(x, y));
    }
  }
  // A ball that touches a wall which still grows breaks it.
  for (const w of s.walls) if (!w.done && s.balls.some((b) => w.cells.some((c) => Math.abs(b.x - ((c % COLS) + 0.5) * CELL) < R + CELL / 2 - 1 && Math.abs(b.y - (Math.floor(c / COLS) + 0.5) * CELL) < R + CELL / 2 - 1))) {
    s.walls = s.walls.filter((v) => v !== w);
    s.lives--;
    s.hurt = 0.5;
    s.noise.push('bad');
    if (!s.lives) {
      s.over = true;
      return;
    }
    break;
  }
  const ready = s.walls.filter((w) => w.done);
  if (!ready.length) return;
  for (const c of ready.flatMap((w) => w.cells)) s.cells[c] = 1;
  s.walls = s.walls.filter((w) => !w.done);
  const before = s.part;
  if (!s.walls.length) s.cells = fill(s.cells, s.balls);
  s.part = s.cells.filter(Boolean).length / s.cells.length;
  s.score += Math.round((s.part - before) * 100) * 10;
  s.noise.push(s.part - before > 0.12 ? 'bonus' : 'tap');
  // A ball inside new land is moved to the closest free place.
  for (const b of s.balls) if (solid(b.x, b.y)) {
    let [best, to] = [1e9, 0];
    s.cells.forEach((c, i) => {
      const d = Math.hypot(((i % COLS) + 0.5) * CELL - b.x, (Math.floor(i / COLS) + 0.5) * CELL - b.y);
      if (!c && d < best) [best, to] = [d, i];
    });
    [b.x, b.y] = [((to % COLS) + 0.5) * CELL, (Math.floor(to / COLS) + 0.5) * CELL];
  }
  if (s.part < GOAL) return;
  s.score += s.stage * 100 + s.lives * 50;
  s.wait = 1.3;
  s.walls = [];
  s.noise.push('win');
}
