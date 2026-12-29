import { seeded } from '@gp/game-sdk';
import { rank, shuffled, suit, type Card } from '../cards/deck.ts';

export type Hand = 'royal' | 'straightFlush' | 'four' | 'full' | 'flush' | 'straight' | 'three' | 'twoPairs' | 'pair' | 'none';
export const POINTS: Record<Hand, number> = { royal: 100, straightFlush: 75, four: 50, full: 25, flush: 20, straight: 15, three: 10, twoPairs: 5, pair: 2, none: 0 };
export function handOf(line: (Card | null)[]): Hand {
  const cards = line.filter((c): c is Card => c !== null);
  const counts = [...new Set(cards.map(rank))].map((r) => cards.filter((c) => rank(c) === r).length).sort((a, b) => b - a);
  if (cards.length === 5) {
    const flush = cards.every((c) => suit(c) === suit(cards[0]));
    const low = cards.map(rank).sort((a, b) => a - b);
    const royal = low.join() === '0,9,10,11,12';
    const straight = counts[0] === 1 && (royal || low[4] - low[0] === 4);
    if (flush && straight) return royal ? 'royal' : 'straightFlush';
    if (counts[0] === 3 && counts[1] === 2) return 'full';
    if (flush) return 'flush';
    if (straight) return 'straight';
  }
  return counts[0] === 4 ? 'four' : counts[0] === 3 ? 'three' : counts[0] === 2 && counts[1] === 2 ? 'twoPairs' : counts[0] === 2 ? 'pair' : 'none';
}
/** Five rows, then five columns. */
export const LINES: number[][] = [...Array.from({ length: 5 }, (_, y) => [0, 1, 2, 3, 4].map((x) => y * 5 + x)), ...Array.from({ length: 5 }, (_, x) => [0, 1, 2, 3, 4].map((y) => y * 5 + x))];
export const total = (grid: (Card | null)[]): number => LINES.reduce((n, line) => n + POINTS[handOf(line.map((i) => grid[i]))], 0);
/** The 25 cards of a game in the order they come. */
export const deal = (seed: number): Card[] => shuffled(seeded(seed)).slice(0, 25);
