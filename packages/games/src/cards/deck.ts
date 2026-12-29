import { shuffle, type Random } from '@gp/game-sdk';

/** 0 to 51, and up to 103 with a second deck. Suits are 0 spades, 1 hearts, 2 diamonds, 3 clubs. Rank 0 is the ace. */
export type Card = number;
export const rank = (card: Card): number => card % 13;
export const suit = (card: Card): number => Math.floor(card / 13) % 4;
export const isRed = (card: Card): boolean => suit(card) === 1 || suit(card) === 2;
export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const nameOf = (card: Card): string => RANKS[rank(card)] + SUITS[suit(card)];
export const shuffled = (random: Random, decks = 1): Card[] => shuffle([...Array(52 * decks).keys()], random);

/** The first `down` cards lie face down. */
export interface Pile { cards: Card[]; down: number }
export interface State { piles: Pile[]; n: Record<string, number> }
export const pile = (cards: Card[] = [], down = 0): Pile => ({ cards, down });
export const topOf = (p: Pile): Card | undefined => p.cards[p.cards.length - 1];

export interface Spot {
  /** Left edge in card widths, top edge in card heights. */
  x: number;
  y: number;
  kind: 'column' | 'home' | 'stock' | 'waste' | 'cell' | 'gone';
  /** How the cards of the pile are spread. */
  fan?: 'down' | 'right';
  /** Space for the spread, in card heights or widths. */
  room?: number;
  /** Shown on the empty place. */
  label?: string;
  /** Shows how many cards are left. */
  count?: boolean;
}
export interface Patience {
  width: number;
  height: number;
  /** Another layout for screens that are higher than wide. */
  tall?: { width: number; height: number };
  spots(state: State, tall?: boolean): Spot[];
  deal(random: Random): State;
  /** Moves the cards from `index` on. Returns false and changes nothing when the rules do not allow it. */
  move(state: State, from: number, index: number, to: number): boolean;
  /** A tap that does something by itself, such as turning the stock. */
  press?(state: State, at: number, index: number): boolean;
  /** Runs after every move. */
  settle?(state: State): void;
  won(state: State): boolean;
  /** Cards done and cards in all. */
  progress(state: State): [number, number];
  /** When a tap has several targets, the highest value wins. Below zero is never chosen by a tap. */
  value?(state: State, from: number, index: number, to: number): number;
  /** Two taps: first the card, then its partner. */
  pairs?: boolean;
  /** The result when it is not the time. It also counts when the game cannot be finished. */
  points?(state: State): number;
}
export const copy = (s: State): State => ({ piles: s.piles.map((p) => ({ cards: p.cards.slice(), down: p.down })), n: { ...s.n } });
/** Cards of a column that were covered are turned over once they are free. */
export function turnOver(game: Patience, state: State): void {
  const spots = game.spots(state);
  state.piles.forEach((p, i) => { if (p.down && p.down === p.cards.length && spots[i].kind !== 'stock') p.down--; });
}
/** Takes the cards from `index` on and lays them on another pile. */
export function carry(state: State, from: number, index: number, to: number): true {
  state.piles[to].cards.push(...state.piles[from].cards.splice(index));
  return true;
}
export interface Step { from: number; index: number; to: number }
/** All moves the rules allow, the most useful first. */
export function steps(game: Patience, state: State): Step[] {
  const out: (Step & { value: number })[] = [];
  state.piles.forEach((p, from) => {
    for (let index = p.down; index < p.cards.length; index++) for (let to = 0; to < state.piles.length; to++) {
      if (to === from) continue;
      const value = game.value?.(state, from, index, to) ?? 0;
      if (value >= 0 && game.move(copy(state), from, index, to)) out.push({ from, index, to, value });
    }
  });
  return out.sort((a, b) => b.value - a.value);
}
export const presses = (game: Patience, state: State): number[] => (game.press ? state.piles.flatMap((p, at) => (game.press!(copy(state), at, Math.max(0, p.cards.length - 1)) ? [at] : [])) : []);
export const isStuck = (game: Patience, state: State): boolean => !game.won(state) && !presses(game, state).length && !steps(game, state).length;
/** Suits build up from the ace, or from the rank in n.base. */
export function fitsHome(state: State, card: Card, home: Pile): boolean {
  const top = topOf(home);
  return top === undefined ? rank(card) === (state.n.base ?? 0) : suit(top) === suit(card) && rank(card) === (rank(top) + 1) % 13 && home.cards.length < 13;
}
/** Swaps suits of one color, or the colors. The deal plays the same and looks new. */
export function recolor(state: State, random: Random): State {
  if (state.n.fixed) return state;
  const [a, b, c] = [random() < 0.5, random() < 0.5, random() < 0.5];
  const black = a ? [3, 0] : [0, 3];
  const red = b ? [2, 1] : [1, 2];
  const [x, y] = c ? [red, black] : [black, red];
  const to = [x[0], y[0], y[1], x[1]];
  for (const p of state.piles) p.cards = p.cards.map((card) => Math.floor(card / 52) * 52 + to[suit(card)] * 13 + rank(card));
  return state;
}
