import { carry, fitsHome, pile, rank, shuffled, topOf, type Patience } from '../cards/deck.ts';

/** 0 to 7 are the rows on both sides, 8 to 11 the homes in the middle. */
export const game: Patience = {
  width: 8.6, height: 4.2,
  spots: () => [...Array.from({ length: 8 }, (_, i) => ({ x: i < 4 ? 0 : 5, y: (i % 4) * 1.06, kind: 'column' as const, fan: 'right' as const, room: 2.6 })), ...Array.from({ length: 4 }, (_, i) => ({ x: 3.8, y: i * 1.06, kind: 'home' as const, label: 'A' }))],
  deal(random) {
    const deck = shuffled(random).filter((c) => rank(c));
    return { piles: [...Array.from({ length: 8 }, () => pile(deck.splice(0, 6))), ...[0, 13, 26, 39].map((c) => pile([c]))], n: {} };
  },
  move(s, from, index, to) {
    if (from > 7) return false;
    const cards = s.piles[from].cards;
    if (index !== cards.length - 1) return false;
    if (to > 7) return fitsHome(s, cards[index], s.piles[to]) && carry(s, from, index, to);
    const top = topOf(s.piles[to]);
    return (top === undefined || rank(top) === rank(cards[index]) + 1) && carry(s, from, index, to);
  },
  value: (s, _, index, to) => (to > 7 ? 9 : s.piles[to].cards.length ? 4 : index ? 1 : -1),
  won: (s) => s.piles.slice(8).every((p) => p.cards.length === 13),
  progress: (s) => [s.piles.slice(8).reduce((n, p) => n + p.cards.length, 0), 52],
};
