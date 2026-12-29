import { carry, fitsHome, pile, rank, shuffled, topOf, type Patience } from '../cards/deck.ts';

/** 0 to 12 are the columns in two rows, 13 to 16 the homes. */
export const game: Patience = {
  width: 8.2, height: 5.6,
  spots: () => [...Array.from({ length: 13 }, (_, i) => ({ x: (i < 7 ? i : i - 7 + 0.5), y: i < 7 ? 0 : 2.85, kind: 'column' as const, fan: 'down' as const, room: i < 7 ? 1.75 : 1.7 })), ...Array.from({ length: 4 }, (_, i) => ({ x: 7.2, y: i * 1.05, kind: 'home' as const, label: 'A' }))],
  deal(random) {
    const deck = shuffled(random);
    // Kings go to the bottom of their column, so they block nothing.
    const columns = Array.from({ length: 13 }, () => deck.splice(0, 4)).map((cards) => pile([...cards.filter((c) => rank(c) === 12), ...cards.filter((c) => rank(c) !== 12)]));
    return { piles: [...columns, pile(), pile(), pile(), pile()], n: {} };
  },
  move(s, from, index, to) {
    if (from > 12) return false;
    const cards = s.piles[from].cards;
    if (index !== cards.length - 1) return false;
    if (to > 12) return fitsHome(s, cards[index], s.piles[to]) && carry(s, from, index, to);
    const top = topOf(s.piles[to]);
    return top !== undefined && rank(top) === rank(cards[index]) + 1 && carry(s, from, index, to);
  },
  // Rather build on long orderly columns than on short ones.
  value: (s, _, __, to) => (to > 12 ? 9 : 1 + Math.min(5, s.piles[to].cards.length) / 10),
  won: (s) => s.piles.slice(13).every((p) => p.cards.length === 13),
  progress: (s) => [s.piles.slice(13).reduce((n, p) => n + p.cards.length, 0), 52],
};
