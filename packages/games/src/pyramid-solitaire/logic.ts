import { pile, rank, shuffled, topOf, type Patience, type State } from '../cards/deck.ts';

const ROW = Array.from({ length: 28 }, (_, i) => Math.floor((Math.sqrt(8 * i + 1) - 1) / 2));
const STOCK = 28;
const WASTE = 29;
const GONE = 30;
/** Both cards of the row below that lie on a card of the pyramid are gone. */
export const isFree = (s: State, at: number): boolean => ROW[at] === 6 || (!s.piles[at + ROW[at] + 1].cards.length && !s.piles[at + ROW[at] + 2].cards.length);
const canTake = (s: State, at: number) => s.piles[at]?.cards.length > 0 && (at < STOCK ? isFree(s, at) : at === WASTE);

/** Pairs that add up to 13 leave the table. The king leaves alone. */
export const game: Patience = {
  width: 7, height: 5, pairs: true,
  spots: () => [...ROW.map((row, i) => ({ x: 3 - row / 2 + (i - (row * (row + 1)) / 2), y: row * 0.45, kind: 'column' as const })), { x: 1.4, y: 3.95, kind: 'stock', count: true, label: '↻' }, { x: 3, y: 3.95, kind: 'waste' }, { x: 5, y: 3.95, kind: 'gone' }],
  deal(random) {
    const deck = shuffled(random);
    return { piles: [...ROW.map((_, i) => pile([deck[i]])), pile(deck.slice(28), 24), pile(), pile()], n: { turns: 0 } };
  },
  move(s, from, index, to) {
    if (!canTake(s, from) || !canTake(s, to) || index !== s.piles[from].cards.length - 1 || rank(topOf(s.piles[from])!) + rank(topOf(s.piles[to])!) !== 11) return false;
    s.piles[GONE].cards.push(s.piles[from].cards.pop()!, s.piles[to].cards.pop()!);
    return true;
  },
  press(s, at) {
    if (at === STOCK) {
      const [stock, waste] = [s.piles[STOCK], s.piles[WASTE]];
      if (stock.cards.length) {
        waste.cards.push(stock.cards.pop()!);
        stock.down = stock.cards.length;
        return true;
      }
      if (!waste.cards.length || s.n.turns >= 2) return false;
      s.n.turns++;
      stock.cards = waste.cards.reverse();
      stock.down = stock.cards.length;
      waste.cards = [];
      return true;
    }
    if (!canTake(s, at) || rank(topOf(s.piles[at])!) !== 12) return false;
    s.piles[GONE].cards.push(s.piles[at].cards.pop()!);
    return true;
  },
  value: (_, from, __, to) => Number(from < STOCK) + Number(to < STOCK),
  won: (s) => s.piles.slice(0, STOCK).every((p) => !p.cards.length),
  progress: (s) => [28 - s.piles.slice(0, STOCK).filter((p) => p.cards.length).length, 28],
};
