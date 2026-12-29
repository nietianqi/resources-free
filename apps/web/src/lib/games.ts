import { games } from '@gp/games/catalog';
import { CATEGORIES, type Category, type Game, type GameText } from '@gp/games/schema';
import { DEFAULT_LANG, langs, type Lang } from '../i18n/config.ts';
import { collection, collectionsWith } from '../i18n/collections.ts';
import { categoryText } from '../i18n/ui.ts';
import type { Card } from './card.ts';

export { games };

export const textOf = (game: Game, lang: Lang): GameText => game.i18n[lang] ?? game.i18n.en;

/** Languages with their own text. Pages in other languages point to English as canonical. */
export const translated = (game: Game): Lang[] => langs.filter((lang) => lang === DEFAULT_LANG || game.i18n[lang]);

/** Languages that search engines may list. Everything else stays playable with noindex. */
export const indexed = (game: Game): Lang[] => langs.filter((lang) => game.i18n[lang]?.index);

/** Date of the last real change. */
export const changed = (game: Game): string => game.updated ?? game.added;

/** The daily puzzle of Sudoku has a page of its own. */
export const dailyHref = (game: Game): string => (game.slug === 'sudoku' ? 'daily-sudoku/' : `games/${game.slug}/?mode=daily`);

export const CHART_SIZE = 10;
export const chart = games.slice(0, CHART_SIZE);

export const toCard = (game: Game, lang: Lang): Card => ({
  slug: game.slug,
  title: textOf(game, lang).title,
  en: game.i18n.en.title,
  tagline: textOf(game, lang).tagline,
  category: game.category,
  tags: game.tags,
  aliases: [...textOf(game, lang).aliases, categoryText[lang][game.category].name,
    ...collectionsWith(game.slug).map((id) => collection(id, lang).name)],
  input: game.input,
  scoreOrder: game.scoreOrder,
  scoreUnit: game.scoreUnit,
  rank: game.rank,
  added: game.added,
});

export const inCategory = (category: Category): Game[] => games.filter((game) => game.category === category);

/** Categories without games stay hidden. */
export const usedCategories: Category[] = CATEGORIES.filter((category) => inCategory(category).length > 0);

/** Search engines get a category page once it holds enough games to be worth a visit. */
export const isSmall = (category: Category): boolean => inCategory(category).length < 4;

/** Ranks grow with every batch, so they settle the order within one day. */
export const newest = [...games].sort((a, b) => b.added.localeCompare(a.added) || b.rank - a.rank);

/** The newest games with at most a few of one category, so that one large batch does not fill the row. */
export function mixed(list: Game[], count: number, each: number): Game[] {
  const used = new Map<Category, number>();
  return list.filter(({ category }) => {
    const n = (used.get(category) ?? 0) + 1;
    used.set(category, n);
    return n <= each;
  }).slice(0, count);
}

export interface PageOf<T> { items: T[]; number: number; total: number }

export function paged<T>(items: T[], size: number): PageOf<T>[] {
  const total = Math.max(1, Math.ceil(items.length / size));
  return Array.from({ length: total }, (_, i) => ({ items: items.slice(i * size, (i + 1) * size), number: i + 1, total }));
}
