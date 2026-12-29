import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export interface State extends Base { size: number; across: string[]; down: string[]; full: number[]; given: boolean[]; at: (number | null)[]; tray: number[]; pick: number; done: boolean }
/** The last number of each row and column is the result. */
const work = (v: number[], ops: string[]): number => v.slice(1).reduce((a, b, i) => (ops[i] === '+' ? a + b : ops[i] === '−' ? a - b : ops[i] === '×' ? a * b : a / b), v[0]);
export function make(random: Random, level: Level): State {
  const size = level === 'easy' ? 3 : 4;
  const n = size - 1;
  const times = size === 3 && random() < 0.4;
  for (;;) {
    const sign = () => Array.from({ length: n - 1 }, () => (random() < 0.5 ? (times ? '×' : '+') : times ? '÷' : '−'));
    const [across, down] = [sign(), sign()];
    const full = Array(size * size).fill(0) as number[];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) full[y * size + x] = 1 + Math.floor(random() * (times ? 9 : 20)) * 1;
    if (times) {
      // Products first, so that every division comes out even.
      if (across[0] === '÷') for (let y = 0; y < n; y++) full[y * size] *= full[y * size + 1];
      if (down[0] === '÷') for (let x = 0; x < n; x++) full[x] *= full[size + x];
    }
    for (let y = 0; y < n; y++) full[y * size + n] = work(full.slice(y * size, y * size + n), across);
    for (let x = 0; x < size; x++) full[n * size + x] = work(Array.from({ length: n }, (_, y) => full[y * size + x]), down);
    const last = work(full.slice(n * size, n * size + n), across);
    if (last !== full[size * size - 1] || full.some((v) => !Number.isInteger(v) || v < 1 || v > 99)) continue;
    const hide = shuffle(full.map((_, i) => i), random).slice(0, level === 'easy' ? 5 : level === 'medium' ? 7 : 11);
    const given = full.map((_, i) => !hide.includes(i));
    return { ...blank(), size, across, down, full, given, at: full.map((v, i) => (given[i] ? v : null)), tray: hide.map((i) => full[i]).sort((a, b) => a - b), pick: -1, done: false };
  }
}
/** True or false once a line is full, null before. */
export function line(s: State, k: number, column: boolean): boolean | null {
  const v = Array.from({ length: s.size }, (_, i) => s.at[column ? i * s.size + k : k * s.size + i]);
  if (v.includes(null)) return null;
  return work((v as number[]).slice(0, -1), column ? s.down : s.across) === v.at(-1);
}
export function act(s: State, name: string): void {
  const n = Number(name.slice(1));
  if (name[0] === 't' && s.tray[n] !== undefined) {
    s.pick = s.pick === n ? -1 : n;
    s.noise.push('tap');
  } else if (name[0] === 'c' && s.given[n] === false) {
    const old = s.at[n];
    if (s.pick < 0 && old === null) return void s.noise.push('bad');
    s.at[n] = s.pick < 0 ? null : s.tray.splice(s.pick, 1)[0];
    if (old !== null) s.tray = [...s.tray, old].sort((a, b) => a - b);
    s.pick = -1;
    s.noise.push('move');
    const all = Array.from({ length: s.size }, (_, k) => [line(s, k, false), line(s, k, true)]).flat();
    if (!all.every(Boolean)) return;
    s.over = s.won = true;
  } else s.noise.push('bad');
}
