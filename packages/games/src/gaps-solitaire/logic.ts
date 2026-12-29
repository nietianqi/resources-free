import { seeded, shuffle } from '@gp/game-sdk';
import { pile, rank, shuffled, suit, topOf, type Patience, type State } from '../cards/deck.ts';

/** Cards at the start of a row that already run from the two upwards in one suit. */
export function ordered(s: State, row: number): number {
  const first = topOf(s.piles[row * 13]);
  let n = 0;
  while (first !== undefined && n < 12) {
    const card = topOf(s.piles[row * 13 + n]);
    if (card === undefined || suit(card) !== suit(first) || rank(card) !== n + 1) break;
    n++;
  }
  return n;
}
const inOrder = (s: State) => [0, 1, 2, 3].reduce((n, row) => n + ordered(s, row), 0);
/** 0 to 51 are four rows of thirteen places and 52 is the button that deals again. */
export const game: Patience = {
  width: 13, height: 5.5,
  spots: (s) => [...Array.from({ length: 52 }, (_, i) => ({ x: i % 13, y: Math.floor(i / 13) * 1.08, kind: 'column' as const, label: i % 13 ? '' : '2' })), { x: 6, y: 4.4, kind: 'stock', label: s.n.deals < 3 ? `↻${3 - s.n.deals}` : '' }],
  deal(random) {
    const deck = shuffled(random).map((c) => (rank(c) ? pile([c]) : pile()));
    return { piles: [...deck, pile()], n: { deals: 0, seed: Math.floor(random() * 1e9) } };
  },
  move(s, from, _, to) {
    if (from > 51 || to > 51 || s.piles[to].cards.length) return false;
    const card = topOf(s.piles[from])!;
    const left = to % 13 ? topOf(s.piles[to - 1]) : undefined;
    const fits = to % 13 ? left !== undefined && suit(left) === suit(card) && rank(card) === rank(left) + 1 : rank(card) === 1;
    if (!fits) return false;
    s.piles[to].cards.push(s.piles[from].cards.pop()!);
    return true;
  },
  press(s, at) {
    if (at !== 52 || s.n.deals >= 3) return false;
    s.n.deals++;
    const keep = [0, 1, 2, 3].map((row) => ordered(s, row));
    const loose = shuffle(s.piles.slice(0, 52).filter((_, i) => i % 13 >= keep[Math.floor(i / 13)]).flatMap((p) => p.cards), seeded(s.n.seed + s.n.deals));
    // Each row gets its gap right behind the cards that stay.
    for (let row = 0; row < 4; row++) for (let x = keep[row]; x < 13; x++) s.piles[row * 13 + x].cards = x === keep[row] || !loose.length ? [] : [loose.pop()!];
    return true;
  },
  value: (s, from, _, to) => {
    // A gap behind a king is dead, so avoid opening one.
    const behind = from % 13 ? topOf(s.piles[from - 1]) : undefined;
    return (to % 13 ? 3 : 5) - (behind !== undefined && rank(behind) === 12 ? 2 : 0);
  },
  won: (s) => inOrder(s) === 48,
  progress: (s) => [inOrder(s), 48],
};
