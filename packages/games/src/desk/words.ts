import { shuffle, type Random } from '@gp/game-sdk';
import { THEMES } from '../word-search/words.ts';
import type { Lang } from './desk.ts';

export interface Entry { theme: string; word: string }
export const entries = (lang: Lang, min = 1, max = 99): Entry[] => Object.entries(THEMES[lang]).flatMap(([theme, list]) => list.split(' ').filter((w) => w.length >= min && w.length <= max).map((word) => ({ theme, word })));
/** The alphabet, or for Chinese and Japanese a mix of the signs that are needed and others. */
export function letters(lang: Lang, need: string, count: number, random: Random, from?: string): string[] {
  if (lang === 'en' || lang === 'pt') return [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  if (lang === 'es') return [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'];
  const own = [...new Set(need)];
  const others = shuffle([...new Set(from ?? entries(lang).map((e) => e.word).join(''))].filter((c) => !own.includes(c)), random);
  return shuffle([...own, ...others.slice(0, count - own.length)], random);
}
