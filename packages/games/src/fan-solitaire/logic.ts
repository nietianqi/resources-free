import { seeded, shuffle } from '@gp/game-sdk';
import { carry, fitsHome, pile, rank, shuffled, suit, topOf, type Patience } from '../cards/deck.ts';

/** 0 to 17 are the fans, 18 to 21 the homes and 22 the button that deals again. */
export const game: Patience = {
  width: 9.6, height: 5.4,
  spots: (s) => [...Array.from({ length: 18 }, (_, i) => ({ x: (i % 5) * 1.92, y: 1.1 + Math.floor(i / 5) * 1.07, kind: 'column' as const, fan: 'right' as const, room: 0.86 })), ...Array.from({ length: 4 }, (_, i) => ({ x: i + 2.4, y: 0, kind: 'home' as const, label: 'A' })), { x: 8.6, y: 0, kind: 'stock', label: s.n.deals < 2 ? `↻${2 - s.n.deals}` : '' }],
  deal(random) {
    const deck = shuffled(random);
    return { piles: [...Array.from({ length: 18 }, () => pile(deck.splice(0, 3))), pile(), pile(), pile(), pile(), pile()], n: { deals: 0, seed: Math.floor(random() * 1e9) } };
  },
  move(s, from, index, to) {
    if (from > 17) return false;
    const cards = s.piles[from].cards;
    if (index !== cards.length - 1) return false;
    if (to > 17) return to < 22 && fitsHome(s, cards[index], s.piles[to]) && carry(s, from, index, to);
    const top = topOf(s.piles[to]);
    return top !== undefined && suit(top) === suit(cards[index]) && rank(top) === rank(cards[index]) + 1 && carry(s, from, index, to);
  },
  press(s, at) {
    if (at !== 22 || s.n.deals >= 2) return false;
    s.n.deals++;
    const deck = shuffle(s.piles.slice(0, 18).flatMap((p) => p.cards), seeded(s.n.seed + s.n.deals));
    for (const p of s.piles.slice(0, 18)) p.cards = deck.splice(0, 3);
    return true;
  },
  value: (_, __, ___, to) => (to > 17 ? 9 : 1),
  won: (s) => s.piles.slice(18, 22).every((p) => p.cards.length === 13),
  progress: (s) => [s.piles.slice(18, 22).reduce((n, p) => n + p.cards.length, 0), 52],
};
