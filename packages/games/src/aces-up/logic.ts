import { carry, pile, rank, shuffled, suit, topOf, type Patience } from '../cards/deck.ts';

const high = (card: number) => (rank(card) + 12) % 13;
/** 0 to 3 are the piles, 4 is the stock and 5 the cards that are out. */
export const game: Patience = {
  width: 5.4, height: 3.4,
  spots: () => [...Array.from({ length: 4 }, (_, i) => ({ x: i + 1.4, y: 0, kind: 'column' as const, fan: 'down' as const })), { x: 0, y: 0, kind: 'stock', count: true }, { x: 0, y: 1.2, kind: 'waste' }],
  deal(random) {
    const deck = shuffled(random);
    return { piles: [...Array.from({ length: 4 }, () => pile([deck.pop()!])), pile(deck, deck.length), pile()], n: {} };
  },
  move(s, from, index, to) {
    // The last card of a pile may move into an empty place.
    if (from > 3 || to > 3 || index !== s.piles[from].cards.length - 1 || !index || s.piles[to].cards.length) return false;
    return carry(s, from, index, to);
  },
  press(s, at, index) {
    if (at === 4) {
      if (!s.piles[4].cards.length) return false;
      for (const p of s.piles.slice(0, 4)) p.cards.push(s.piles[4].cards.pop()!);
      s.piles[4].down = s.piles[4].cards.length;
      return true;
    }
    const cards = s.piles[at]?.cards;
    if (at > 3 || !cards?.length || index !== cards.length - 1) return false;
    const card = cards[index];
    const beaten = s.piles.slice(0, 4).some((p, i) => i !== at && p.cards.length && suit(topOf(p)!) === suit(card) && high(topOf(p)!) > high(card));
    return beaten && carry(s, at, index, 5);
  },
  won: (s) => s.piles[5].cards.length === 48,
  progress: (s) => [s.piles[5].cards.length, 48],
  points: (s) => 52 - s.piles[5].cards.length - s.piles[4].cards.length,
};
