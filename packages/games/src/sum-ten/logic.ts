import type { Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const [COLS, ROWS, SECONDS] = [9, 13, 120];
/** Zero is an empty place. */
export interface State extends Base { left: number; grid: number[]; from: number; to: number; tapped: boolean; seen: number }
export function make(random: Random): State {
  // The sum of all numbers can be divided by ten, so nothing stops a perfect game from the start.
  const grid = Array.from({ length: COLS * ROWS }, () => 1 + Math.floor(random() * 9));
  let rest = grid.reduce((a, b) => a + b, 0) % 10;
  for (let i = 0; rest; i = (i + 1) % grid.length) if (grid[i] > 1) {
    grid[i]--;
    rest--;
  }
  return { ...blank(), left: SECONDS, grid, from: -1, to: -1, tapped: false, seen: 0 };
}
export function area(a: number, b: number): number[] {
  const [ax, ay, bx, by] = [a % COLS, Math.floor(a / COLS), b % COLS, Math.floor(b / COLS)];
  const out: number[] = [];
  for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) out.push(y * COLS + x);
  return out;
}
export const sum = (s: State, cells: number[]): number => cells.reduce((all, i) => all + s.grid[i], 0);
/** Any rectangle that adds up to ten, or null when nothing is left to do. */
export function find(s: State): [number, number] | null {
  for (let a = 0; a < s.grid.length; a++) for (let y = Math.floor(a / COLS); y < ROWS; y++) for (let x = a % COLS; x < COLS; x++) {
    const total = sum(s, area(a, y * COLS + x));
    if (total === 10) return [a, y * COLS + x];
    if (total > 10) break;
  }
  return null;
}
function take(s: State): void {
  const cells = area(s.from, s.to);
  const full = cells.filter((i) => s.grid[i]);
  if (sum(s, cells) === 10) {
    for (const i of full) s.grid[i] = 0;
    s.score += full.length;
    s.noise.push('score');
    s.over = !find(s);
  } else if (full.length > 1) s.noise.push('bad');
  s.from = s.to = -1;
  s.tapped = false;
}
export function act(s: State, name: string): void {
  if (name === 'drop~') {
    if (s.from < 0) return;
    // A short tap marks the first corner, the second tap the opposite one.
    if (s.from === s.to && !s.tapped) s.tapped = true;
    else take(s);
    return;
  }
  const n = parseInt(name.slice(1));
  if (name.endsWith('~')) {
    if (s.from >= 0) s.to = n;
  } else if (s.from < 0) {
    s.from = s.to = n;
    s.noise.push('tap');
  } else {
    s.to = n;
    s.tapped = true;
  }
}
export function tick(s: State, dt: number): boolean {
  const before = Math.ceil(s.left * 4);
  s.left = Math.max(0, s.left - dt);
  s.over ||= !s.left;
  return s.over || Math.ceil(s.left * 4) !== before;
}
