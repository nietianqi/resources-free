import Fuse from 'fuse.js';
import type { Lang } from '../i18n/config.ts';
import type { Card } from './card.ts';

const lists = new Map<Lang, Promise<Card[]>>();

/** Loads the game list once per page view. A failed load is forgotten, so it can be retried. */
export function loadCards(lang: Lang): Promise<Card[]> {
  let list = lists.get(lang);
  if (!list) {
    list = fetch(`/search/${lang}.json`).then((response) => {
      if (!response.ok) throw new Error(`Search index: ${response.status}`);
      return response.json() as Promise<Card[]>;
    });
    list.catch(() => lists.delete(lang));
    lists.set(lang, list);
  }
  return list;
}

export function createSearch(cards: Card[]): (query: string) => Card[] {
  const fuse = new Fuse(cards, {
    keys: [
      { name: 'title', weight: 3 },
      { name: 'aliases', weight: 2 },
      { name: 'en', weight: 2 },
      { name: 'tags', weight: 1.5 },
      { name: 'tagline', weight: 0.5 },
    ],
    threshold: 0.32,
    ignoreLocation: true,
    ignoreDiacritics: true,
  });
  return (query) => fuse.search(query.normalize('NFKC').trim()).map((result) => result.item);
}
