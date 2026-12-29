import { carry, fitsHome, pile, rank, shuffled, suit, topOf, type Patience } from '../cards/deck.ts';

/** 0 to 9 are the columns, 10 to 17 the homes, 18 the stock and 19 the waste. */
export const game: Patience = {
  width: 10, height: 4.7,
  spots: () => [
    ...Array.from({ length: 10 }, (_, x) => ({ x, y: 1.1, kind: 'column' as const, fan: 'down' as const })),
    ...Array.from({ length: 8 }, (_, i) => ({ x: i + 2, y: 0, kind: 'home' as const, label: 'A' })), { x: 0, y: 0, kind: 'stock', count: true }, { x: 1, y: 0, kind: 'waste' }],
  deal(random) {
    const deck = shuffled(random, 2);
    const columns = Array.from({ length: 10 }, () => pile(deck.splice(0, 4)));
    return { piles: [...columns, ...Array.from({ length: 8 }, () => pile()), pile(deck, deck.length), pile()], n: {} };
  },
  move(s, from, index, to) {
    if ((from > 9 && from !== 19) || to > 17) return false;
    const cards = s.piles[from].cards;
    if (index !== cards.length - 1) return false;
    const card = cards[index];
    if (to > 9) return fitsHome(s, card, s.piles[to]) && carry(s, from, index, to);
    const top = topOf(s.piles[to]);
    return (top === undefined || (suit(top) === suit(card) && rank(top) === rank(card) + 1)) && carry(s, from, index, to);
  },
  press(s, at) {
    const stock = s.piles[18];
    if (at !== 18 || !stock.cards.length) return false;
    stock.down--;
    return carry(s, 18, stock.cards.length - 1, 19);
  },
  value: (s, from, index, to) => (to > 9 ? 9 : s.piles[to].cards.length ? 5 : from < 10 && !index ? -1 : 1),
  won: (s) => s.piles.slice(10, 18).every((p) => p.cards.length === 13),
  progress: (s) => [s.piles.slice(10, 18).reduce((n, p) => n + p.cards.length, 0), 104],
};
