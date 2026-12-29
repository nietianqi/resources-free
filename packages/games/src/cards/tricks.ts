import { rank, suit, type Card } from './deck.ts';

/** Ace high: 0 for the two up to 12 for the ace. */
export const height = (card: Card): number => (rank(card) + 12) % 13;
export interface Trick { cards: { seat: number; card: Card }[] }
/** The seat that takes the trick. Trumps beat every other suit. */
export function taker(trick: Trick, trump = -1): number {
  const lead = suit(trick.cards[0].card);
  const value = (card: Card) => (suit(card) === trump ? 200 : suit(card) === lead ? 100 : 0) + height(card);
  return [...trick.cards].sort((a, b) => value(b.card) - value(a.card))[0].seat;
}
/** Cards of the led suit, or the whole hand when there are none. */
export function follow(hand: Card[], trick: Trick): Card[] {
  if (!trick.cards.length) return hand;
  const same = hand.filter((card) => suit(card) === suit(trick.cards[0].card));
  return same.length ? same : hand;
}
