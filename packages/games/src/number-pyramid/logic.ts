import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export interface State extends Base { rows: number; full: number[]; given: boolean[]; at: (number | null)[]; pick: number }
/** Bricks count from the top: row r starts at r(r+1)/2 and rests on the two below it. */
export const index = (r: number, i: number): number => (r * (r + 1)) / 2 + i;
/** How often each brick of the lowest row is part of a brick. */
function parts(rows: number, r: number, i: number): number[] {
  if (r === rows - 1) return Array.from({ length: rows }, (_, k) => Number(k === i));
  const [a, b] = [parts(rows, r + 1, i), parts(rows, r + 1, i + 1)];
  return a.map((v, k) => v + b[k]);
}
/** Adds a row to a basis. Returns false when it says nothing new. */
function grow(basis: number[][], row: number[]): boolean {
  let v = [...row];
  for (const b of basis) {
    const lead = b.findIndex((x) => Math.abs(x) > 1e-9);
    const f = v[lead] / b[lead];
    v = v.map((x, i) => x - f * b[i]);
  }
  if (v.every((x) => Math.abs(x) < 1e-9)) return false;
  basis.push(v);
  return true;
}
export function make(random: Random, level: Level): State {
  const rows = level === 'easy' ? 4 : level === 'medium' ? 5 : 6;
  const full = Array(index(rows, 0)).fill(0) as number[];
  for (let i = 0; i < rows; i++) full[index(rows - 1, i)] = 1 + Math.floor(random() * (level === 'hard' ? 12 : 9));
  for (let r = rows - 2; r >= 0; r--) for (let i = 0; i <= r; i++) full[index(r, i)] = full[index(r + 1, i)] + full[index(r + 1, i + 1)];
  // Just enough bricks to find all others.
  const all = Array.from({ length: rows }, (_, r) => Array.from({ length: r + 1 }, (__, i) => [r, i])).flat();
  const basis: number[][] = [];
  const show = new Set<number>();
  for (const [r, i] of shuffle(all, random)) if (grow(basis, parts(rows, r, i))) show.add(index(r, i));
  const given = full.map((_, i) => show.has(i));
  if (level === 'easy') given[given.indexOf(false)] = true;
  return { ...blank(), rows, full, given, at: full.map((v, i) => (given[i] ? v : null)), pick: given.indexOf(false) };
}
/** A brick that is not the sum of the two below it. */
export function wrong(s: State, n: number): boolean {
  for (let r = 0; r < s.rows - 1; r++) for (let i = 0; i <= r; i++) {
    const [top, a, b] = [index(r, i), index(r + 1, i), index(r + 1, i + 1)];
    if (![top, a, b].includes(n)) continue;
    const [x, y, z] = [s.at[top], s.at[a], s.at[b]];
    if (x !== null && y !== null && z !== null && x !== y + z) return true;
  }
  return false;
}
export function act(s: State, name: string): void {
  const n = Number(name.slice(1));
  if (name[0] === 'b' && s.given[n] === false) s.pick = n;
  else if (name[0] === 'n' && s.pick >= 0) {
    const next = (s.at[s.pick] ?? 0) * 10 + n;
    if (next > 999 || !next) return void s.noise.push('bad');
    s.at[s.pick] = next;
  } else if (name === 'back' && s.pick >= 0) s.at[s.pick] = Math.floor((s.at[s.pick] ?? 0) / 10) || null;
  else return void s.noise.push('bad');
  s.noise.push('tap');
  if (s.at.every((v, i) => v === s.full[i])) s.over = s.won = true;
}
