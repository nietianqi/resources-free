import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base, type Lang } from '../desk/desk.ts';
import { entries, type Entry } from '../desk/words.ts';

export const SECONDS = 120;
export interface State extends Base { left: number; theme: string; word: string; mix: string[]; pick: number[]; list: Entry[]; words: number; skipped: string }
const pool = (lang: Lang) => entries(lang, lang === 'zh' ? 3 : lang === 'ja' ? 4 : 5, 8);
export function scramble(word: string, random: Random): string[] {
  let mix = [...word];
  for (let i = 0; i < 20 && mix.join('') === word; i++) mix = shuffle([...word], random);
  return mix;
}
function draw(s: State, random: Random, lang: Lang): void {
  if (!s.list.length) s.list = shuffle(pool(lang), random);
  const { theme, word } = s.list.pop()!;
  Object.assign(s, { theme, word, mix: scramble(word, random), pick: [] });
}
export function make(random: Random, _: unknown, lang: Lang): State {
  const s = { ...blank(), left: SECONDS, list: [], words: 0, skipped: '' } as unknown as State;
  draw(s, random, lang);
  return s;
}
export function act(s: State, name: string, random: Random, lang: Lang): void {
  const n = Number(name.slice(1));
  if (name === 'skip') {
    s.skipped = s.word;
    s.left = Math.max(0.1, s.left - 5);
    s.noise.push('bad');
    return draw(s, random, lang);
  }
  if (name === 'back' && s.pick.length) s.pick.pop();
  else if (name[0] === 'l' && s.mix[n] && !s.pick.includes(n)) s.pick.push(n);
  else return void s.noise.push('bad');
  s.noise.push('tap');
  if (s.pick.length < s.word.length) return;
  if (s.pick.map((i) => s.mix[i]).join('') === s.word) {
    s.score += s.word.length;
    s.words++;
    s.skipped = '';
    s.noise.push('score');
    draw(s, random, lang);
  } else {
    s.pick = [];
    s.noise.push('bad');
  }
}
export function tick(s: State, dt: number): boolean {
  const before = Math.ceil(s.left * 4);
  s.left -= dt;
  if (s.left <= 0) {
    s.left = 0;
    s.over = true;
  }
  return s.over || Math.ceil(s.left * 4) !== before;
}
