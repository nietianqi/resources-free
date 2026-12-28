import type { Category, Game } from '@gp/games/schema';

/** What lists and search need to know about a game. Also the format of /search/{lang}.json. */
export interface Card {
  slug: string;
  title: string;
  /** English title, so it can be found from every language. */
  en: string;
  tagline: string;
  category: Category;
  tags: string[];
  aliases?: string[];
  input: Game['input'];
  scoreOrder: Game['scoreOrder'];
  scoreUnit: Game['scoreUnit'];
  rank: number;
  added: string;
}
