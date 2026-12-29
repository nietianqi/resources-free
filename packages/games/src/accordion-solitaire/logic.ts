import { pile, rank, shuffled, suit, topOf, type Patience } from '../cards/deck.ts';

const WIDE = 9;
/** One long row in lines of nine. A pile goes onto the first or the third one to its left. */
export const game: Patience = {
  width: WIDE, height: 6.2,
  spots: () => Array.from({ length: 52 }, (_, i) => ({ x: i % WIDE, y: Math.floor(i / WIDE) * 1.03, kind: 'column' as const })),
  deal: (random) => ({ piles: shuffled(random).map((card) => pile([card])), n: {} }),
  move(s, from, index, to) {
    const [a, b] = [topOf(s.piles[from]), topOf(s.piles[to])];
    if (a === undefined || b === undefined || index !== s.piles[from].cards.length - 1 || (from - to !== 1 && from - to !== 3)) return false;
    if (suit(a) !== suit(b) && rank(a) !== rank(b)) return false;
    s.piles[to].cards.push(...s.piles[from].cards);
    // The row closes up.
    s.piles.splice(from, 1);
    s.piles.push(pile());
    return true;
  },
  value: (_, from, __, to) => from - to,
  won: (s) => !s.piles[1].cards.length,
  progress: (s) => [52 - s.piles.filter((p) => p.cards.length).length, 51],
  points: (s) => s.piles.filter((p) => p.cards.length).length,
};
