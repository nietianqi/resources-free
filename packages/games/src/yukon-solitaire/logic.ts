import { carry, fitsHome, isRed, pile, rank, shuffled, topOf, type Patience } from '../cards/deck.ts';

/** 0 to 6 are the columns, 7 to 10 the homes. */
export const game: Patience = {
  width: 8.2, height: 4.4,
  spots: () => [...Array.from({ length: 7 }, (_, x) => ({ x, y: 0, kind: 'column' as const, fan: 'down' as const })), ...Array.from({ length: 4 }, (_, i) => ({ x: 7.2, y: i * 1.05, kind: 'home' as const, label: 'A' }))],
  deal(random) {
    const deck = shuffled(random);
    // One card in the first column. The others get 1 to 6 covered cards and five open ones.
    const columns = Array.from({ length: 7 }, (_, i) => pile(deck.splice(0, i ? i + 5 : 1), i));
    return { piles: [...columns, pile(), pile(), pile(), pile()], n: {} };
  },
  move(s, from, index, to) {
    if (from > 6) return false;
    const cards = s.piles[from].cards;
    const card = cards[index];
    if (to > 6) return index === cards.length - 1 && fitsHome(s, card, s.piles[to]) && carry(s, from, index, to);
    const top = topOf(s.piles[to]);
    // A whole group moves, whatever lies on the card.
    const fits = top === undefined ? rank(card) === 12 : rank(top) === rank(card) + 1 && isRed(top) !== isRed(card);
    return fits && carry(s, from, index, to);
  },
  value(s, from, index, to) {
    if (to > 6) return 9;
    if (!index) return s.piles[to].cards.length ? 3 : -1;
    return index === s.piles[from].down ? 6 : 1;
  },
  won: (s) => s.piles.slice(7).every((p) => p.cards.length === 13),
  progress: (s) => [s.piles.slice(7).reduce((n, p) => n + p.cards.length, 0), 52],
};
