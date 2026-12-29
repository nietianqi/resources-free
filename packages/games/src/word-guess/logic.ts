import type { Random } from '@gp/game-sdk';
import { blank, type Base, type Lang } from '../desk/desk.ts';
import { entries, letters } from '../desk/words.ts';

export const PETALS = 7;
export interface State extends Base { theme: string; word: string; keys: string[]; tried: string[]; bad: number; solved: boolean; used: string[] }
function draw(s: State, random: Random, lang: Lang): void {
  let list = entries(lang, lang === 'zh' ? 2 : 4).filter((e) => !s.used.includes(e.word));
  if (!list.length) {
    s.used = [];
    list = entries(lang, lang === 'zh' ? 2 : 4);
  }
  const { theme, word } = list[Math.floor(random() * list.length)];
  s.used.push(word);
  Object.assign(s, { theme, word, keys: letters(lang, word, 24, random), tried: [], bad: 0, solved: false });
}
export function make(random: Random, _: unknown, lang: Lang): State {
  const s = { ...blank(), used: [] } as unknown as State;
  draw(s, random, lang);
  return s;
}
export function act(s: State, name: string, random: Random, lang: Lang): void {
  if (name === 'next' && s.solved) {
    draw(s, random, lang);
    s.noise.push('move');
    return;
  }
  const key = name.slice(1);
  if (name[0] !== 'k' || s.solved || !s.keys.includes(key) || s.tried.includes(key)) return void s.noise.push('bad');
  s.tried.push(key);
  if (!s.word.includes(key)) {
    s.bad++;
    s.noise.push('bad');
    s.over = s.bad >= PETALS;
    return;
  }
  s.noise.push('tap');
  if (![...s.word].every((c) => s.tried.includes(c))) return;
  s.solved = true;
  s.score++;
  s.noise.push('score');
}
