import { carry, fitsHome, isRed, pile, rank, shuffled, topOf, type Patience } from '../cards/deck.ts';

/** 0 to 3 are the columns, 4 to 7 the homes, 8 the reserve, 9 the stock and 10 the waste. */
export const game: Patience = {
  width: 6.6, height: 4.4,
  spots: (s) => [
    ...Array.from({ length: 4 }, (_, i) => ({ x: i + 2.5, y: 1.15, kind: 'column' as const, fan: 'down' as const })),
    ...Array.from({ length: 4 }, (_, i) => ({ x: i + 2.5, y: 0, kind: 'home' as const, label: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][s.n.base] })),
    { x: 0, y: 1.15, kind: 'cell', fan: 'down', room: 1.6, count: true }, { x: 0, y: 0, kind: 'stock', label: '↻', count: true }, { x: 1.05, y: 0, kind: 'waste' }],
  deal(random) {
    const deck = shuffled(random);
    const reserve = pile(deck.splice(0, 13), 12);
    const first = deck.pop()!;
    const columns = Array.from({ length: 4 }, () => pile([deck.pop()!]));
    return { piles: [...columns, pile([first]), pile(), pile(), pile(), reserve, pile(deck, deck.length), pile()], n: { base: rank(first) } };
  },
  move(s, from, index, to) {
    if ((from > 3 && from !== 8 && from !== 10) || to > 7) return false;
    const cards = s.piles[from].cards;
    const card = cards[index];
    const last = index === cards.length - 1;
    if (to > 3) return last && fitsHome(s, card, s.piles[to]) && carry(s, from, index, to);
    // Columns move as a whole or by their last card.
    if (!last && (from > 3 || index)) return false;
    const top = topOf(s.piles[to]);
    return (top === undefined || (isRed(top) !== isRed(card) && rank(top) === (rank(card) + 1) % 13)) && carry(s, from, index, to);
  },
  press(s, at) {
    const [stock, waste] = [s.piles[9], s.piles[10]];
    if (at !== 9 || (!stock.cards.length && !waste.cards.length)) return false;
    if (stock.cards.length) waste.cards.push(...stock.cards.splice(-3).reverse());
    else stock.cards = waste.cards.splice(0).reverse();
    stock.down = stock.cards.length;
    return true;
  },
  // The reserve fills an empty column at once.
  settle(s) {
    const reserve = s.piles[8];
    for (const p of s.piles.slice(0, 4)) if (!p.cards.length && reserve.cards.length) p.cards.push(reserve.cards.pop()!);
    reserve.down = Math.max(0, reserve.cards.length - 1);
  },
  value: (s, from, index, to) => (to > 3 ? 9 : from === 8 ? 7 : from < 4 && !s.piles[to].cards.length ? -1 : from < 4 ? (index ? -1 : 4) : 2),
  won: (s) => s.piles.slice(4, 8).every((p) => p.cards.length === 13),
  progress: (s) => [s.piles.slice(4, 8).reduce((n, p) => n + p.cards.length, 0), 52],
};
