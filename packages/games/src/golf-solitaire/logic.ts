import { carry, pile, rank, shuffled, topOf, type Patience } from '../cards/deck.ts';

/** 0 to 6 are the columns, 7 is the stock, 8 the pile you play on. */
export const game: Patience = {
  width: 7, height: 3.7,
  spots: () => [...Array.from({ length: 7 }, (_, x) => ({ x, y: 0, kind: 'column' as const, fan: 'down' as const, room: 1.3 })), { x: 2, y: 2.6, kind: 'stock', count: true }, { x: 3.5, y: 2.6, kind: 'waste' }],
  deal(random) {
    const deck = shuffled(random);
    const columns = Array.from({ length: 7 }, (_, i) => pile(deck.slice(i * 5, i * 5 + 5)));
    return { piles: [...columns, pile(deck.slice(35, 51), 16), pile([deck[51]])], n: {} };
  },
  move(s, from, index, to) {
    const cards = s.piles[from].cards;
    if (from > 6 || to !== 8 || index !== cards.length - 1 || Math.abs(rank(cards[index]) - rank(topOf(s.piles[8])!)) !== 1) return false;
    return carry(s, from, index, to);
  },
  press(s, at) {
    const stock = s.piles[7];
    if (at !== 7 || !stock.cards.length) return false;
    stock.down--;
    return carry(s, 7, stock.cards.length - 1, 8);
  },
  // Prefer the card that lets another one follow.
  value: (s, from) => {
    const r = rank(topOf(s.piles[from])!);
    return s.piles.slice(0, 7).filter((p, i) => p.cards.length && Math.abs(rank(p.cards.at(i === from ? -2 : -1) ?? -9) - r) === 1).length;
  },
  won: (s) => s.piles.slice(0, 7).every((p) => !p.cards.length),
  progress: (s) => [35 - s.piles.slice(0, 7).reduce((n, p) => n + p.cards.length, 0), 35],
  /** Cards left on the table. Every card still in the stock takes one off once the table is empty. */
  points: (s) => {
    const left = s.piles.slice(0, 7).reduce((n, p) => n + p.cards.length, 0);
    return left || -s.piles[7].cards.length;
  },
};
