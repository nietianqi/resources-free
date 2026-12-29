import { pile, rank, shuffled, topOf, type Patience } from '../cards/deck.ts';

const beside = (a: number, b: number) => a !== b && Math.abs((a % 5) - (b % 5)) <= 1 && Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) <= 1;
/** 0 to 24 are the grid, 25 is the stock and 26 the pairs that are out. */
export const game: Patience = {
  width: 6.3, height: 5.2, pairs: true,
  spots: () => [...Array.from({ length: 25 }, (_, i) => ({ x: (i % 5) + 1.3, y: Math.floor(i / 5) * 1.04, kind: 'column' as const })), { x: 0, y: 0, kind: 'stock', count: true, label: '↥' }, { x: 0, y: 1.2, kind: 'gone' }],
  deal(random) {
    const deck = shuffled(random);
    return { piles: [...Array.from({ length: 25 }, () => pile([deck.pop()!])), pile(deck, deck.length), pile()], n: {} };
  },
  move(s, from, _, to) {
    if (from > 24 || to > 24 || !beside(from, to) || !s.piles[to].cards.length || rank(topOf(s.piles[from])!) !== rank(topOf(s.piles[to])!)) return false;
    s.piles[26].cards.push(s.piles[from].cards.pop()!, s.piles[to].cards.pop()!);
    return true;
  },
  /** The stock closes the gaps: all cards move up in reading order and new ones follow. */
  press(s, at) {
    if (at !== 25 || s.piles.slice(0, 25).every((p) => p.cards.length)) return false;
    const cards = s.piles.slice(0, 25).flatMap((p) => p.cards);
    const before = JSON.stringify(s.piles.slice(0, 25));
    while (cards.length < 25 && s.piles[25].cards.length) cards.push(s.piles[25].cards.pop()!);
    for (let i = 0; i < 25; i++) s.piles[i].cards = i < cards.length ? [cards[i]] : [];
    s.piles[25].down = s.piles[25].cards.length;
    return JSON.stringify(s.piles.slice(0, 25)) !== before;
  },
  won: (s) => s.piles[26].cards.length === 52,
  progress: (s) => [s.piles[26].cards.length, 52],
  points: (s) => s.piles[26].cards.length / 2,
};
