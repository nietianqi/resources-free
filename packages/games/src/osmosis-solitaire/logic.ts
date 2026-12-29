import { carry, pile, rank, shuffled, suit, topOf, type Patience } from '../cards/deck.ts';

/** 0 to 3 are the reserves, 4 to 7 the rows of one suit each, 8 the stock and 9 the waste. */
export const game: Patience = {
  width: 8.4, height: 4.3,
  spots: () => [
    ...Array.from({ length: 4 }, (_, i) => ({ x: 0, y: i * 1.08, kind: 'cell' as const, count: true })),
    ...Array.from({ length: 4 }, (_, i) => ({ x: 1.3, y: i * 1.08, kind: 'home' as const, fan: 'right' as const, room: 4.5 })), { x: 7.4, y: 0, kind: 'stock', label: '↻', count: true }, { x: 7.4, y: 1.2, kind: 'waste' }],
  deal(random) {
    const deck = shuffled(random);
    const reserves = Array.from({ length: 4 }, () => pile(deck.splice(0, 4), 3));
    const first = deck.pop()!;
    return { piles: [...reserves, pile([first]), pile(), pile(), pile(), pile(deck, deck.length), pile()], n: { base: rank(first) } };
  },
  move(s, from, index, to) {
    if ((from > 3 && from !== 9) || to < 4 || to > 7 || index !== s.piles[from].cards.length - 1) return false;
    const card = topOf(s.piles[from])!;
    const row = s.piles[to].cards;
    if (!row.length) return rank(card) === s.n.base && s.piles[to - 1].cards.length > 0 && carry(s, from, index, to);
    if (suit(row[0]) !== suit(card)) return false;
    // A rank has to lie in the row above first. The top row takes everything.
    return (to === 4 || s.piles[to - 1].cards.some((c) => rank(c) === rank(card))) && carry(s, from, index, to);
  },
  press(s, at) {
    const [stock, waste] = [s.piles[8], s.piles[9]];
    if (at !== 8 || (!stock.cards.length && !waste.cards.length)) return false;
    if (stock.cards.length) waste.cards.push(...stock.cards.splice(-3).reverse());
    else stock.cards = waste.cards.splice(0).reverse();
    stock.down = stock.cards.length;
    return true;
  },
  value: (_, from) => (from < 4 ? 9 : 5),
  won: (s) => s.piles.slice(4, 8).every((p) => p.cards.length === 13),
  progress: (s) => [s.piles.slice(4, 8).reduce((n, p) => n + p.cards.length, 0), 52],
};
