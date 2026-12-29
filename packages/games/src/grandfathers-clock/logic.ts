import { carry, pile, rank, shuffled, suit, topOf, type Card, type Patience, type State } from '../cards/deck.ts';

/** The first card at one o'clock to twelve o'clock: 10 ♥, J ♠, Q ♦, K ♣, 2 ♥, 3 ♠, 4 ♦, 5 ♣, 6 ♥, 7 ♠, 8 ♦, 9 ♣. */
export const FIRST: Card[] = [22, 10, 37, 51, 14, 2, 29, 43, 18, 6, 33, 47];
/** An hour is done once its last card shows the hour. */
export const isDone = (s: State, hour: number): boolean => rank(topOf(s.piles[hour])!) === hour;
/** 0 to 11 are the hours, 12 to 19 the columns. */
export const game: Patience = {
  width: 13.2, height: 5.4, tall: { width: 8, height: 8.6 },
  spots: (_, tall) => [
    ...FIRST.map((_, i) => ({ x: (tall ? 3.5 : 2.15) + 2.15 * Math.sin(((i + 1) * Math.PI) / 6), y: 2.18 - 2.14 * Math.cos(((i + 1) * Math.PI) / 6), kind: 'home' as const })),
    ...Array.from({ length: 8 }, (_, i) => ({ x: (tall ? 0 : 5.3) + i, y: tall ? 5.5 : 0.1, kind: 'column' as const, fan: 'down' as const, room: tall ? 2.05 : 4 }))],
  deal(random) {
    const deck = shuffled(random).filter((c) => !FIRST.includes(c));
    return { piles: [...FIRST.map((c) => pile([c])), ...Array.from({ length: 8 }, () => pile(deck.splice(0, 5)))], n: { fixed: 1 } };
  },
  move(s, from, index, to) {
    if (from < 12 || index !== s.piles[from].cards.length - 1) return false;
    const card = s.piles[from].cards[index];
    const top = topOf(s.piles[to]);
    if (to < 12) return !isDone(s, to) && suit(top!) === suit(card) && rank(card) === (rank(top!) + 1) % 13 && carry(s, from, index, to);
    return (top === undefined || rank(top) === rank(card) + 1) && carry(s, from, index, to);
  },
  value: (s, _, index, to) => (to < 12 ? 9 : s.piles[to].cards.length ? 4 : index ? 1 : -1),
  won: (s) => s.piles.slice(12).every((p) => !p.cards.length),
  progress: (s) => [52 - s.piles.slice(12).reduce((n, p) => n + p.cards.length, 0), 52],
};
