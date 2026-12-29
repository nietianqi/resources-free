import type { Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const ROUNDS = 13;
export interface State extends Base { dice: number[]; keep: boolean[]; left: number; card: number[] }
export const make = (): State => ({ ...blank(), dice: [0, 0, 0, 0, 0], keep: Array(5).fill(false), left: 3, card: Array(ROUNDS).fill(-1) });
/** Points of five dice in one line of the card: 0–5 the numbers, 6 three alike, 7 four alike, 8 full house, 9 four in a row, 10 five in a row, 11 five alike, 12 any dice. */
export function points(dice: number[], line: number): number {
  const sum = dice.reduce((a, b) => a + b, 0);
  const count = [1, 2, 3, 4, 5, 6].map((n) => dice.filter((d) => d === n).length);
  const most = Math.max(...count);
  if (line < 6) return count[line] * (line + 1);
  if (line === 6) return most >= 3 ? sum : 0;
  if (line === 7) return most >= 4 ? sum : 0;
  if (line === 8) return most === 5 || (most === 3 && count.includes(2)) ? 25 : 0;
  const run = Math.max(...count.map((_, i) => count.slice(i).findIndex((c) => !c)).map((n, i) => (n < 0 ? 6 - i : n)));
  if (line === 9) return run >= 4 ? 30 : 0;
  if (line === 10) return run >= 5 ? 40 : 0;
  if (line === 11) return most === 5 ? 50 : 0;
  return sum;
}
export const upper = (card: number[]): number => card.slice(0, 6).reduce((a, b) => a + Math.max(0, b), 0);
export const total = (card: number[]): number => card.reduce((a, b) => a + Math.max(0, b), 0) + (upper(card) >= 63 ? 35 : 0);
export function act(s: State, name: string, random: Random): void {
  const n = Number(name.slice(1));
  if (name === 'roll' && s.left) {
    s.dice = s.dice.map((d, i) => (s.keep[i] ? d : 1 + Math.floor(random() * 6)));
    s.left--;
    s.noise.push('move');
  } else if (name[0] === 'd' && s.left < 3 && s.left) {
    s.keep[n] = !s.keep[n];
    s.noise.push('tap');
  } else if (name[0] === 'c' && s.left < 3 && s.card[n] < 0) {
    s.card[n] = points(s.dice, n);
    s.noise.push(s.card[n] ? 'score' : 'bad');
    s.score = total(s.card);
    s.dice = [0, 0, 0, 0, 0];
    s.keep = Array(5).fill(false);
    s.left = 3;
    s.over = !s.card.includes(-1);
  } else s.noise.push('bad');
}
