import type { Random, SoundName } from '@gp/game-sdk';
import type { Pad } from '../action/action.ts';

export const [COLS, ROWS, CELL] = [6, 13, 40];
export const [W, H] = [COLS * CELL + 100, ROWS * CELL];
export interface Piece { x: number; y: number; gems: number[] }
export interface State { score: number; over: boolean; noise: SoundName[]; cells: number[]; piece: Piece; next: number[]; gone: number; chain: number; flash: Set<number>; wait: number; anchor: number; used: boolean; repeat: number; fast: boolean }
export const level = (s: State): number => 1 + Math.floor(s.gone / 25);
/** Rows per second. */
export const pace = (n: number): number => Math.min(9, 0.9 + (n - 1) * 0.42);
const fresh = (s: Pick<State, 'gone'>, random: Random): number[] => Array.from({ length: 3 }, () => 1 + Math.floor(random() * (s.gone >= 100 ? 6 : 5)));
export function make(random: Random): State {
  const base = { gone: 0 };
  return { score: 0, over: false, noise: [], cells: Array(COLS * ROWS).fill(0), piece: { x: 2, y: -2, gems: fresh(base, random) }, next: fresh(base, random), gone: 0, chain: 0, flash: new Set(), wait: 0, anchor: 2, used: false, repeat: 0, fast: false };
}
/** Whether the piece may stand with its top at row y. Rows above the board are free. */
export function free(cells: number[], x: number, y: number): boolean {
  if (x < 0 || x >= COLS) return false;
  const low = Math.ceil(y) + 2;
  if (low >= ROWS) return false;
  for (let r = Math.max(0, Math.floor(y)); r <= low; r++) if (cells[r * COLS + x]) return false;
  return true;
}
/** Every gem in a line of three or more, in all four directions. */
export function lines(cells: number[]): Set<number> {
  const out = new Set<number>();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const c = cells[y * COLS + x];
    if (c) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const run = [0];
      for (let k = 1; ; k++) {
        const [a, b] = [x + dx * k, y + dy * k];
        if (a < 0 || a >= COLS || b < 0 || b >= ROWS || cells[b * COLS + a] !== c) break;
        run.push(k);
      }
      if (run.length >= 3) for (const k of run) out.add((y + dy * k) * COLS + x + dx * k);
    }
  }
  return out;
}
/** Gems above a gap fall down. */
export function settle(cells: number[]): number[] {
  const out = Array(COLS * ROWS).fill(0);
  for (let x = 0; x < COLS; x++) {
    let to = ROWS - 1;
    for (let y = ROWS - 1; y >= 0; y--) if (cells[y * COLS + x]) out[to-- * COLS + x] = cells[y * COLS + x];
  }
  return out;
}
function land(s: State): void {
  const top = Math.floor(s.piece.y);
  s.piece.gems.forEach((gem, k) => {
    if (top + k >= 0) s.cells[(top + k) * COLS + s.piece.x] = gem;
  });
  s.noise.push('tap');
  s.over = top < 0 && !lines(s.cells).size;
  s.piece.gems = [];
  s.chain = 0;
  s.fast = false;
  look(s);
}
function look(s: State): void {
  s.flash = lines(s.cells);
  s.wait = s.flash.size ? 0.32 : 0.08;
  if (!s.flash.size) return;
  s.chain++;
  s.gone += s.flash.size;
  s.score += s.flash.size * 10 * s.chain;
  s.noise.push(s.chain > 1 ? 'bonus' : 'score');
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return;
    if (s.flash.size) {
      s.cells = settle(s.cells.map((c, i) => (s.flash.has(i) ? 0 : c)));
      look(s);
      return;
    }
    s.wait = 0;
    s.piece = { x: 2, y: -2, gems: s.next };
    s.next = fresh(s, random);
    s.anchor = 2;
    pad.x0 = pad.x;
    s.used = true;
    if (!free(s.cells, 2, -2)) s.over = true;
    return;
  }
  const p = s.piece;
  const go = (dx: number) => {
    if (!free(s.cells, p.x + dx, p.y)) return false;
    p.x += dx;
    s.noise.push('move');
    return true;
  };
  const turn = () => {
    p.gems = [p.gems[2], p.gems[0], p.gems[1]];
    s.noise.push('move');
  };
  // Keys: one step at once, then more while the key is held.
  const side = Number(pad.right) - Number(pad.left);
  if (!side) s.repeat = 0;
  else if (s.repeat <= 0) {
    go(side);
    s.repeat = s.repeat === 0 ? 0.24 : 0.07;
  } else s.repeat = s.repeat - dt || -1;
  if (pad.keys.some((k) => k === 'ArrowUp' || k === 'KeyW')) turn();
  if (pad.keys.includes('Space')) s.fast = true;
  if (pad.tap) {
    s.anchor = p.x;
    s.used = false;
  }
  if (pad.held) {
    const to = Math.max(0, Math.min(COLS - 1, s.anchor + Math.round((pad.x - pad.x0) / (CELL * 0.9))));
    while (p.x !== to && Math.abs(pad.x - pad.x0) > Math.abs(pad.y - pad.y0) * 0.7) {
      s.used = true;
      if (!go(Math.sign(to - p.x))) break;
    }
    if (pad.y - pad.y0 > 70 && pad.y - pad.y0 > 1.6 * Math.abs(pad.x - pad.x0) && !s.used) {
      s.used = true;
      s.fast = true;
    }
  }
  if (pad.release && !s.used && Math.hypot(pad.x - pad.x0, pad.y - pad.y0) < 14) turn();
  const down = dt * (s.fast ? 60 : pad.down ? Math.max(14, pace(level(s))) : pace(level(s)));
  if (free(s.cells, p.x, p.y + down)) p.y += down;
  else {
    p.y = Math.ceil(p.y);
    if (!free(s.cells, p.x, p.y)) p.y = Math.floor(p.y - 1e-9);
    land(s);
  }
}
