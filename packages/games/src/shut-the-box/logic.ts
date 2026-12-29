import type { Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const ROUNDS = 5;
export interface State extends Base { round: number; open: boolean[]; dice: number[]; pick: number[]; stuck: boolean; list: number[] }
const all = (): boolean[] => Array(9).fill(true);
export const make = (): State => ({ ...blank(), round: 1, open: all(), dice: [], pick: [], stuck: false, list: [] });
export const need = (s: State): number => s.dice.reduce((a, b) => a + b, 0);
/** Every way to reach the sum with open numbers. */
export function ways(open: boolean[], sum: number, from = 1): number[][] {
  if (!sum) return [[]];
  const out: number[][] = [];
  for (let n = from; n <= Math.min(9, sum); n++) if (open[n - 1]) for (const rest of ways(open, sum - n, n + 1)) out.push([n, ...rest]);
  return out;
}
/** With 7, 8 and 9 shut one die is enough. */
export const single = (s: State): boolean => !s.open[6] && !s.open[7] && !s.open[8];
export function act(s: State, name: string, random: Random): void {
  const n = Number(name.slice(1));
  if (name === 'next' && s.stuck) {
    s.round++;
    Object.assign(s, { open: all(), dice: [], pick: [], stuck: false });
    s.noise.push('tap');
  } else if ((name === 'roll' || name === 'one') && !s.dice.length && (name === 'roll' || single(s))) {
    s.dice = Array.from({ length: name === 'one' ? 1 : 2 }, () => 1 + Math.floor(random() * 6));
    s.noise.push('move');
    if (!ways(s.open, need(s)).length) end(s);
  } else if (name[0] === 't' && s.dice.length && !s.stuck && s.open[n - 1]) {
    const pick = s.pick.includes(n) ? s.pick.filter((v) => v !== n) : [...s.pick, n];
    const sum = pick.reduce((a, b) => a + b, 0);
    if (sum > need(s)) return void s.noise.push('bad');
    s.pick = pick;
    s.noise.push('tap');
    if (sum < need(s)) return;
    for (const v of pick) s.open[v - 1] = false;
    Object.assign(s, { pick: [], dice: [] });
    s.noise.push('score');
    if (!s.open.includes(true)) end(s);
  } else s.noise.push('bad');
}
function end(s: State): void {
  const shut = s.open.reduce((sum, open, i) => sum + (open ? 0 : i + 1), 0);
  s.list.push(shut === 45 ? 60 : shut);
  s.score += s.list.at(-1)!;
  s.stuck = true;
  s.pick = [];
  s.noise.push(shut === 45 ? 'win' : 'bad');
  s.over = s.round === ROUNDS;
}
