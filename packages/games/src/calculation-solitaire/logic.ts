import { carry, pile, rank, RANKS, shuffled, topOf, type Patience, type State } from '../cards/deck.ts';

/** The rank that home number `at` (0 to 3) needs next. It counts up by at + 1. */
export const wanted = (s: State, at: number): number => (((s.piles[at].cards.length + 1) * (at + 1) - 1) % 13);

/** 0 to 3 are the homes, 4 to 7 the piles for waiting and 8 the open card with the stock under it. */
export const game: Patience = {
  width: 5.5, height: 4,
  spots: (s) => [
    ...Array.from({ length: 4 }, (_, i) => ({ x: i + 1.5, y: 0.22, kind: 'home' as const, label: s.piles[i].cards.length < 13 ? RANKS[wanted(s, i)] : '' })),
    ...Array.from({ length: 4 }, (_, i) => ({ x: i + 1.5, y: 1.5, kind: 'column' as const, fan: 'down' as const })), { x: 0, y: 0.22, kind: 'cell' }],
  deal(random) {
    // Ace, two, three and four are laid out first.
    const deck = shuffled(random).filter((c) => c > 3);
    return { piles: [0, 1, 2, 3].map((c) => pile([c])).concat([pile(), pile(), pile(), pile(), pile(deck, deck.length - 1)]), n: {} };
  },
  move(s, from, index, to) {
    if (from < 4 || to > 7 || index !== s.piles[from].cards.length - 1) return false;
    const card = topOf(s.piles[from])!;
    if (to < 4) return s.piles[to].cards.length < 13 && rank(card) === wanted(s, to) && carry(s, from, index, to);
    return from === 8 && carry(s, from, index, to);
  },
  value: (s, _, __, to) => (to < 4 ? 9 : -s.piles[to].cards.length / 100 + 1),
  won: (s) => s.piles.slice(0, 4).every((p) => p.cards.length === 13),
  progress: (s) => [s.piles.slice(0, 4).reduce((n, p) => n + p.cards.length, 0), 52],
};
