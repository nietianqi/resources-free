import { shuffle, type Random } from '@gp/game-sdk';

/** 0 to 103: eight runs of thirteen. The number of suits decides which suit a run has. */
export type Card = number;
export type Suits = 1 | 2 | 4;
export interface Column { cards: Card[]; /** Number of face-down cards at the start of the column. */ hidden: number }
export interface Table { suits: Suits; stock: Card[]; columns: Column[]; done: Card[] }

export const rank = (card: Card): number => card % 13;
/** 0 spades, 1 hearts, 2 diamonds, 3 clubs. */
export const suit = (card: Card, suits: Suits): number => Math.floor(card / 13) % suits;

export function deal(suits: Suits, random: Random): Table {
  const deck = shuffle([...Array(104).keys()], random);
  const columns = Array.from({ length: 10 }, (_, i) => {
    const cards = deck.splice(0, i < 4 ? 6 : 5);
    return { cards, hidden: cards.length - 1 };
  });
  return { suits, stock: deck, columns, done: [] };
}
const follows = (table: Table, upper: Card, lower: Card) => rank(upper) === rank(lower) + 1 && suit(upper, table.suits) === suit(lower, table.suits);

/** The card with everything on it, if that is one run of a single suit. */
export function pickUp(table: Table, card: Card): { from: number; run: Card[] } | null {
  for (let from = 0; from < 10; from++) {
    const { cards, hidden } = table.columns[from];
    const at = cards.indexOf(card);
    if (at < 0) continue;
    const run = cards.slice(at);
    return at >= hidden && run.every((c, i) => !i || follows(table, run[i - 1], c)) ? { from, run } : null;
  }
  return null;
}
export function accepts(table: Table, to: number, card: Card): boolean {
  const top = table.columns[to].cards.at(-1);
  return top === undefined || rank(top) === rank(card) + 1;
}
/** Turns up the last card and takes away finished runs from king to ace. */
function tidy(table: Table): void {
  for (const column of table.columns) {
    const run = column.cards.slice(-13);
    if (column.cards.length - 13 >= column.hidden && run.length === 13 && rank(run[0]) === 12 && run.every((c, i) => !i || follows(table, run[i - 1], c))) {
      column.cards.length -= 13;
      table.done.push(run[0]);
    }
    if (column.hidden && column.hidden >= column.cards.length) column.hidden = column.cards.length - 1;
    column.hidden = Math.max(0, column.hidden);
  }
}
export function move(table: Table, card: Card, to: number): boolean {
  const picked = pickUp(table, card);
  if (!picked || picked.from === to || !accepts(table, to, card)) return false;
  table.columns[picked.from].cards.length -= picked.run.length;
  table.columns[to].cards.push(...picked.run);
  tidy(table);
  return true;
}
export const canDeal = (table: Table): boolean => table.stock.length > 0 && table.columns.every((column) => column.cards.length > 0);
/** One new card on every column. Not allowed while a column is empty. */
export function dealRow(table: Table): boolean {
  if (!canDeal(table)) return false;
  for (const column of table.columns) column.cards.push(table.stock.pop()!);
  tidy(table);
  return true;
}
export const isWon = (table: Table): boolean => table.done.length === 8;

/** Same suit first, then any fitting card, then an empty column. */
export function bestTarget(table: Table, card: Card): number | null {
  const picked = pickUp(table, card);
  if (!picked) return null;
  const alone = table.columns[picked.from].cards.length === picked.run.length;
  let best: number | null = null;
  let value = 0;
  table.columns.forEach(({ cards }, i) => {
    if (i === picked.from || !accepts(table, i, card)) return;
    const top = cards.at(-1);
    const worth = top === undefined ? (alone ? 0 : 1) : follows(table, top, card) ? 1000 + cards.length : 10 + cards.length;
    if (worth > value) [best, value] = [i, worth];
  });
  return best;
}
/** A move that joins a suit, turns up a card, or empties a column. */
export function hint(table: Table): { card: Card; to: number } | null {
  let best: { card: Card; to: number } | null = null;
  let value = 0;
  for (const column of table.columns) {
    for (let at = column.hidden; at < column.cards.length; at++) {
      const card = column.cards[at];
      const to = bestTarget(table, card);
      if (to === null || !pickUp(table, card)) continue;
      const top = table.columns[to].cards.at(-1);
      const before = at > 0 && at > column.hidden ? column.cards[at - 1] : undefined;
      // Moving a card from one fitting place to another of the same worth leads nowhere.
      if (before !== undefined && rank(before) === rank(card) + 1 && (top === undefined || !follows(table, top, card) || follows(table, before, card))) continue;
      const worth = (top === undefined ? 0 : follows(table, top, card) ? 40 : 10) + (at === column.hidden ? (at ? 30 : 15) : 0) + rank(card) / 20 + 1;
      if (worth > value) [best, value] = [{ card, to }, worth];
    }
  }
  return best;
}
export function isTable(value: unknown): value is Table {
  const table = value as Table | null;
  if (!table || ![1, 2, 4].includes(table.suits) || !Array.isArray(table.stock) || !Array.isArray(table.done) || !Array.isArray(table.columns) || table.columns.length !== 10) return false;
  if (!table.columns.every((c) => Array.isArray(c?.cards) && Number.isInteger(c.hidden) && c.hidden >= 0 && c.hidden <= Math.max(0, c.cards.length - 1))) return false;
  const all = [...table.stock, ...table.columns.flatMap((c) => c.cards)];
  return all.length === 104 - table.done.length * 13 && new Set(all).size === all.length && all.every((c) => Number.isInteger(c) && c >= 0 && c < 104);
}
