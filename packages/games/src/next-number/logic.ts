import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const [HEARTS, SECONDS] = [3, 30];
export type Rule = 'add' | 'times' | 'grow' | 'pair' | 'sum' | 'square' | 'swing' | 'double';
export interface State extends Base { hearts: number; left: number; stage: number; list: number[]; answer: number; four: number[]; rule: Rule; how: [number, number]; picked: number; seen: boolean }
const between = (random: Random, a: number, b: number) => a + Math.floor(random() * (b - a + 1));
/** A row of six numbers. The last one is the answer. */
export function series(stage: number, random: Random): { rule: Rule; list: number[]; how: [number, number] } {
  const rules: Rule[] = stage < 4 ? ['add', 'add', 'times'] : stage < 9 ? ['add', 'times', 'grow', 'pair', 'square'] : ['grow', 'pair', 'sum', 'square', 'swing', 'double'];
  const rule = rules[Math.floor(random() * rules.length)];
  const hard = Math.min(10, stage);
  const [a, d, e] = [between(random, 1, 9 + hard), between(random, 2, 5 + hard), between(random, 2, 4 + Math.floor(hard / 2))];
  const down = random() < 0.35;
  const list = [a];
  if (rule === 'add') {
    if (down) list[0] = a + d * 6;
    while (list.length < 6) list.push(list.at(-1)! + (down ? -d : d));
    return { rule, list, how: [down ? -d : d, 0] };
  }
  if (rule === 'times') {
    const f = between(random, 2, 3);
    list[0] = between(random, 1, f === 2 ? 7 : 3);
    while (list.length < 6) list.push(list.at(-1)! * f);
    return { rule, list, how: [f, 0] };
  }
  if (rule === 'grow') {
    while (list.length < 6) list.push(list.at(-1)! + e + list.length - 1);
    return { rule, list, how: [e, 1] };
  }
  if (rule === 'pair') {
    const minus = Math.max(1, d - between(random, 1, 3));
    while (list.length < 6) list.push(list.at(-1)! + (list.length % 2 ? d : -minus));
    return { rule, list, how: [d, minus] };
  }
  if (rule === 'sum') {
    list.push(between(random, 1, 6));
    while (list.length < 6) list.push(list.at(-1)! + list.at(-2)!);
    return { rule, list, how: [0, 0] };
  }
  if (rule === 'square') {
    const [from, more] = [between(random, 1, 6), random() < 0.5 ? 0 : between(random, 1, 4)];
    return { rule, list: Array.from({ length: 6 }, (_, i) => (from + i) ** 2 + more), how: [from, more] };
  }
  if (rule === 'swing') {
    const b = between(random, 10, 40);
    return { rule, list: Array.from({ length: 6 }, (_, i) => (i % 2 ? b - e * ((i - 1) / 2) : a + d * (i / 2))), how: [d, e] };
  }
  const plus = between(random, 1, 3);
  list[0] = between(random, 1, 5);
  while (list.length < 6) list.push(list.at(-1)! * 2 + plus);
  return { rule: 'double', list, how: [2, plus] };
}
function ask(s: State, random: Random): void {
  const { rule, list, how } = series(s.stage, random);
  const answer = list.pop()!;
  const near = [list.at(-1)! + (list.at(-1)! - list.at(-2)!), answer + 1, answer - 1, answer + 2, answer - 2, answer + 10, answer - 3, answer + how[0]];
  const wrong = shuffle([...new Set(near)].filter((n) => n !== answer), random).slice(0, 3);
  Object.assign(s, { rule, list, how, answer, four: shuffle([answer, ...wrong], random), picked: -1, seen: false, left: SECONDS });
}
export function make(random: Random): State {
  const s = { ...blank(), hearts: HEARTS, stage: 1 } as unknown as State;
  ask(s, random);
  return s;
}
function show(s: State, picked: number): void {
  s.picked = picked;
  s.seen = true;
  if (picked >= 0 && s.four[picked] === s.answer) {
    s.score += 10 + Math.floor(s.left / 3);
    return void s.noise.push('score');
  }
  s.hearts--;
  s.noise.push('bad');
  s.over = !s.hearts;
}
export function act(s: State, name: string, random: Random): void {
  if (name === 'next' && s.seen) {
    s.stage++;
    s.noise.push('move');
    return ask(s, random);
  }
  if (name[0] === 'a' && !s.seen && s.four[Number(name[1])] !== undefined) show(s, Number(name[1]));
}
export function tick(s: State, dt: number): boolean {
  if (s.seen) return false;
  const before = Math.ceil(s.left * 4);
  s.left = Math.max(0, s.left - dt);
  if (!s.left) show(s, -1);
  return Math.ceil(s.left * 4) !== before;
}
