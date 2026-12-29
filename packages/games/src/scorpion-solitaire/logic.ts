import { carry, pile, rank, shuffled, suit, topOf, type Card, type Patience, type State } from '../cards/deck.ts';

const isFull = (cards: Card[]) => cards.length === 13 && cards.every((card, i) => rank(card) === 12 - i && suit(card) === suit(cards[0]));
/** Pairs that already lie in order. */
const joined = (s: State) => s.piles.slice(0, 7).reduce((n, p) => n + p.cards.filter((card, i) => i > p.down && suit(card) === suit(p.cards[i - 1]) && rank(card) === rank(p.cards[i - 1]) - 1).length, 0);

/** 0 to 6 are the columns and 7 the three cards kept back. */
export const game: Patience = {
  width: 8.1, height: 4.5,
  spots: () => [...Array.from({ length: 7 }, (_, x) => ({ x, y: 0, kind: 'column' as const, fan: 'down' as const })), { x: 7.1, y: 0, kind: 'stock', count: true }],
  deal(random) {
    const deck = shuffled(random);
    return { piles: [...Array.from({ length: 7 }, (_, i) => pile(deck.splice(0, 7), i < 4 ? 3 : 0)), pile(deck, 3)], n: {} };
  },
  move(s, from, index, to) {
    if (from > 6 || to > 6) return false;
    const card = s.piles[from].cards[index];
    const top = topOf(s.piles[to]);
    return (top === undefined ? rank(card) === 12 && index > 0 : suit(top) === suit(card) && rank(top) === rank(card) + 1) && carry(s, from, index, to);
  },
  press(s, at) {
    if (at !== 7 || !s.piles[7].cards.length) return false;
    s.piles[7].cards.splice(0).forEach((card, i) => s.piles[i].cards.push(card));
    s.piles[7].down = 0;
    return true;
  },
  value: (s, from, index) => (index === s.piles[from].down ? 5 : 1),
  won: (s) => s.piles.filter((p) => p.cards.length).length === 4 && s.piles.every((p) => !p.cards.length || (!p.down && isFull(p.cards))),
  progress: (s) => [joined(s), 48],
};
