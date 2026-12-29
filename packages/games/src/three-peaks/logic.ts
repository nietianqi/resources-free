import { carry, pile, rank, shuffled, topOf, type Patience, type State } from '../cards/deck.ts';

/** Rows of 3, 6, 9 and 10 cards. Each entry gives the column in half cards. */
export const SEATS: [number, number][] = [
  ...[3, 9, 15].map((x): [number, number] => [x, 0]),
  ...[2, 4, 8, 10, 14, 16].map((x): [number, number] => [x, 1]),
  ...[1, 3, 5, 7, 9, 11, 13, 15, 17].map((x): [number, number] => [x, 2]),
  ...[0, 2, 4, 6, 8, 10, 12, 14, 16, 18].map((x): [number, number] => [x, 3]),
];
/** The cards that lie on a seat. */
export const COVER = SEATS.map(([x, y]) => SEATS.flatMap(([a, b], i) => (b === y + 1 && Math.abs(a - x) === 1 ? [i] : [])));
const STOCK = 28;
const WASTE = 29;
const isFree = (s: State, at: number) => COVER[at].every((i) => !s.piles[i].cards.length);
const near = (a: number, b: number) => [1, 12].includes(Math.abs(rank(a) - rank(b)));

export const game: Patience = {
  width: 10, height: 4,
  spots: () => [...SEATS.map(([x, y]) => ({ x: x / 2, y: y * 0.55, kind: 'column' as const })), { x: 3.4, y: 2.95, kind: 'stock', count: true }, { x: 5.2, y: 2.95, kind: 'waste' }],
  deal(random) {
    const deck = shuffled(random);
    return { piles: [...SEATS.map((_, i) => pile([deck[i]], i < 18 ? 1 : 0)), pile(deck.slice(28, 51), 23), pile([deck[51]])], n: { score: 0, streak: 0 } };
  },
  move(s, from, index, to) {
    if (from >= STOCK || to !== WASTE || !isFree(s, from) || !near(s.piles[from].cards[index], topOf(s.piles[WASTE])!)) return false;
    s.n.streak++;
    s.n.score += s.n.streak * 10 + (from < 3 ? 100 : 0);
    return carry(s, from, index, to);
  },
  press(s, at) {
    const stock = s.piles[STOCK];
    if (at !== STOCK || !stock.cards.length) return false;
    stock.down--;
    s.n.streak = 0;
    return carry(s, STOCK, stock.cards.length - 1, WASTE);
  },
  // Covered cards stay face down until both cards on them are gone.
  settle: (s) => s.piles.slice(0, STOCK).forEach((p, i) => p.cards.length && (p.down = isFree(s, i) ? 0 : 1)),
  value: (s, from) => s.piles.slice(0, STOCK).filter((p, i) => i !== from && p.cards.length && !p.down && near(p.cards[0], s.piles[from].cards[0])).length,
  won: (s) => s.piles.slice(0, STOCK).every((p) => !p.cards.length),
  progress: (s) => [28 - s.piles.slice(0, STOCK).filter((p) => p.cards.length).length, 28],
  points: (s) => s.n.score,
};
