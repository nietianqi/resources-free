import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export interface State extends Base { size: number; given: boolean[]; at: (number | null)[]; pick: number }
export const sum = (size: number): number => (size * (size * size + 1)) / 2;
const turn = (v: number[], n: number): number[] => v.map((_, i) => v[(n - 1 - (i % n)) * n + Math.floor(i / n)]);
const flip = (v: number[], n: number): number[] => v.map((_, i) => v[Math.floor(i / n) * n + n - 1 - (i % n)]);
const BASE: Record<number, number[]> = { 3: [2, 7, 6, 9, 5, 1, 4, 3, 8], 4: [16, 3, 2, 13, 5, 10, 11, 8, 9, 6, 7, 12, 4, 15, 14, 1] };
export function solution(size: number, random: Random): number[] {
  let v = BASE[size];
  for (let k = Math.floor(random() * 4); k; k--) v = turn(v, size);
  if (random() < 0.5) v = flip(v, size);
  if (random() < 0.5) v = v.map((x) => size * size + 1 - x);
  if (size === 4 && random() < 0.5) {
    // The two middle rows and columns can change places together.
    const o = [0, 2, 1, 3];
    v = v.map((_, i) => v[o[Math.floor(i / 4)] * 4 + o[i % 4]]);
  }
  return v;
}
export function make(random: Random, level: Level): State {
  const size = level === 'easy' ? 3 : 4;
  const full = solution(size, random);
  const show = shuffle(full.map((_, i) => i), random).slice(0, level === 'easy' ? 3 : level === 'medium' ? 8 : 5);
  const given = full.map((_, i) => show.includes(i));
  return { ...blank(), size, given, at: full.map((v, i) => (given[i] ? v : null)), pick: -1 };
}
export const lines = (n: number): number[][] => [
  ...Array.from({ length: n }, (_, r) => Array.from({ length: n }, (__, c) => r * n + c)),
  ...Array.from({ length: n }, (_, c) => Array.from({ length: n }, (__, r) => r * n + c)),
  Array.from({ length: n }, (_, i) => i * n + i),
  Array.from({ length: n }, (_, i) => i * n + n - 1 - i),
];
export const total = (s: State, line: number[]): number => line.reduce((a, i) => a + (s.at[i] ?? 0), 0);
export const full = (s: State, line: number[]): boolean => line.every((i) => s.at[i] !== null);
export const free = (s: State): number[] => s.at.map((_, i) => i + 1).filter((n) => !s.at.includes(n));
export function act(s: State, name: string): void {
  const n = Number(name.slice(1));
  if (name[0] === 't' && free(s).includes(n)) s.pick = s.pick === n ? -1 : n;
  else if (name[0] === 'c' && s.given[n] === false && (s.pick > 0 || s.at[n] !== null)) {
    const old = s.at[n];
    s.at[n] = s.pick > 0 ? s.pick : null;
    // A number that was already there goes back into the hand.
    s.pick = s.pick > 0 && old !== null ? old : -1;
  } else return void s.noise.push('bad');
  s.noise.push('tap');
  if (lines(s.size).every((l) => full(s, l) && total(s, l) === sum(s.size))) s.over = s.won = true;
}
