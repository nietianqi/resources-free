import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base, type Level } from '../desk/desk.ts';

export const SECONDS = 180;
/** Fractions stay exact: over, under. */
export type Num = [number, number];
export const OPS = ['+', '−', '×', '÷'];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export function calc([a, b]: Num, [c, d]: Num, op: string): Num | null {
  const [n, m] = op === '+' ? [a * d + c * b, b * d] : op === '−' ? [a * d - c * b, b * d] : op === '×' ? [a * c, b * d] : [a * d, b * c];
  if (!m) return null;
  const g = gcd(n, m) * Math.sign(m);
  return [n / g, m / g];
}
export const show = ([n, m]: Num): string => (m === 1 ? String(n).replace('-', '−') : `${String(n).replace('-', '−')}/${m}`);
/** One way to make 24 as text, using only the given signs. */
export function solve(list: { v: Num; t: string }[], ops: string[]): string | null {
  if (list.length === 1) return list[0].v[0] === 24 && list[0].v[1] === 1 ? list[0].t : null;
  for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) if (i !== j) for (const op of ops) {
    if ((op === '+' || op === '×') && i > j) continue;
    const v = calc(list[i].v, list[j].v, op);
    if (!v) continue;
    const out = solve([...list.filter((_, k) => k !== i && k !== j), { v, t: `(${list[i].t} ${op} ${list[j].t})` }], ops);
    if (out) return out;
  }
  return null;
}
const answer = (cards: number[], ops = OPS) => solve(cards.map((n) => ({ v: [n, 1] as Num, t: String(n) })), ops)?.slice(1, -1) ?? null;
export interface State extends Base { level: Level; left: number; cards: number[]; way: string; now: (Num | null)[]; past: (Num | null)[][]; pick: number; op: string; seen: string }
function draw(s: State, random: Random): void {
  const top = s.level === 'easy' ? 9 : s.level === 'medium' ? 10 : 13;
  for (;;) {
    const cards = Array.from({ length: 4 }, () => 1 + Math.floor(random() * top));
    const plain = answer(cards, ['+', '−']);
    const simple = plain ?? answer(cards, ['+', '−', '×']);
    const any = simple ?? answer(cards);
    if (!any || (s.level === 'easy' && !simple) || (s.level === 'hard' && plain)) continue;
    s.cards = shuffle(cards, random);
    s.way = any;
    break;
  }
  Object.assign(s, { now: s.cards.map((n) => [n, 1] as Num), past: [], pick: -1, op: '' });
}
export function make(random: Random, level: Level): State {
  const s = { ...blank(), level, left: SECONDS, seen: '' } as unknown as State;
  draw(s, random);
  return s;
}
export function act(s: State, name: string, random: Random): void {
  const n = Number(name.slice(1));
  if (name === 'skip') {
    s.seen = `${s.way} = 24`;
    s.noise.push('bad');
    return draw(s, random);
  }
  if (name === 'undo' && s.past.length) {
    s.now = s.past.pop()!;
    Object.assign(s, { pick: -1, op: '' });
    s.noise.push('tap');
  } else if (name[0] === 'o' && s.pick >= 0) {
    s.op = OPS[n];
    s.noise.push('tap');
  } else if (name[0] === 'c' && s.now[n]) {
    if (s.pick < 0 || !s.op || s.pick === n) {
      s.pick = s.pick === n ? -1 : n;
      s.op = '';
      return void s.noise.push('tap');
    }
    const v = calc(s.now[s.pick]!, s.now[n]!, s.op);
    if (!v) return void s.noise.push('bad');
    s.past.push([...s.now]);
    s.now[n] = v;
    s.now[s.pick] = null;
    Object.assign(s, { pick: n, op: '' });
    s.noise.push('move');
    if (s.now.filter(Boolean).length > 1) return;
    if (v[0] === 24 && v[1] === 1) {
      s.score++;
      s.seen = '';
      s.noise.push('score');
      draw(s, random);
    } else s.noise.push('bad');
  } else s.noise.push('bad');
}
export function tick(s: State, dt: number): boolean {
  const before = Math.ceil(s.left * 4);
  s.left = Math.max(0, s.left - dt);
  s.over = !s.left;
  return s.over || Math.ceil(s.left * 4) !== before;
}
