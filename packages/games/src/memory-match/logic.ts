import { shuffle, type Random } from '@gp/game-sdk';

export interface Card { symbol: number; matched: boolean; up: boolean }
export const SYMBOLS = 15;

export function deal(pairs: number, random: Random): Card[] {
  const symbols = shuffle([...Array(SYMBOLS).keys()], random).slice(0, pairs);
  return shuffle([...symbols, ...symbols], random).map((symbol) => ({ symbol, matched: false, up: false }));
}

/** Turns a card over. Returns the pair once two cards are up. */
export function flip(cards: Card[], index: number): { pair: [number, number]; match: boolean } | null {
  const card = cards[index];
  if (!card || card.up || card.matched) return null;
  const first = cards.findIndex((c) => c.up);
  card.up = true;
  if (first < 0) return null;
  const match = cards[first].symbol === card.symbol;
  if (match)
    for (const i of [first, index]) {
      cards[i].matched = true;
      cards[i].up = false;
    }
  return { pair: [first, index], match };
}
