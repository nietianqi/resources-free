import { shuffle, type Random } from '@gp/game-sdk';

/** 0 to 51. Suits in the order spades, hearts, diamonds, clubs. Rank 0 is the ace. */
export type Card = number;
export const suit = (card: Card) => Math.floor(card / 13);
export const rank = (card: Card) => card % 13;
export const isRed = (card: Card) => suit(card) === 1 || suit(card) === 2;

export interface Column { cards: Card[]; /** Number of face-down cards at the start of the column. */ hidden: number }
export interface Table { draw: 1 | 3; stock: Card[]; waste: Card[]; homes: Card[][]; columns: Column[] }
export type Pile = { kind: 'waste' } | { kind: 'home'; i: number } | { kind: 'column'; i: number };

export function deal(draw: 1 | 3, random: Random): Table {
  const deck = shuffle([...Array(52).keys()], random);
  const columns = Array.from({ length: 7 }, (_, i) => ({ cards: deck.splice(0, i + 1), hidden: i }));
  return { draw, stock: deck, waste: [], homes: [[], [], [], []], columns };
}

export const cardsOf = (table: Table, pile: Pile): Card[] =>
  pile.kind === 'waste' ? table.waste : pile.kind === 'home' ? table.homes[pile.i] : table.columns[pile.i].cards;

/** Finds the pile of a card that may be moved, with everything on top of it. */
export function pickUp(table: Table, card: Card): { from: Pile; run: Card[] } | null {
  if (table.waste.at(-1) === card) return { from: { kind: 'waste' }, run: [card] };
  for (let i = 0; i < 4; i++) if (table.homes[i].at(-1) === card) return { from: { kind: 'home', i }, run: [card] };
  for (let i = 0; i < 7; i++) {
    const { cards, hidden } = table.columns[i];
    const at = cards.indexOf(card);
    if (at >= hidden && at >= 0) return { from: { kind: 'column', i }, run: cards.slice(at) };
  }
  return null;
}

export function accepts(table: Table, to: Pile, run: Card[]): boolean {
  const [card] = run;
  const top = cardsOf(table, to).at(-1);
  if (to.kind === 'waste') return false;
  if (to.kind === 'home') return run.length === 1 && suit(card) === to.i && rank(card) === table.homes[to.i].length;
  return top === undefined ? rank(card) === 12 : isRed(top) !== isRed(card) && rank(top) === rank(card) + 1;
}

export function move(table: Table, card: Card, to: Pile): boolean {
  const picked = pickUp(table, card);
  if (!picked || !accepts(table, to, picked.run)) return false;
  const { from, run } = picked;
  if (from.kind === to.kind && (from as { i?: number }).i === (to as { i?: number }).i) return false;
  cardsOf(table, from).splice(-run.length);
  cardsOf(table, to).push(...run);
  if (from.kind === 'column') {
    const column = table.columns[from.i];
    if (column.hidden && column.hidden === column.cards.length) column.hidden--;
  }
  return true;
}

/** Turns cards over, or turns the waste back into the stock. */
export function turn(table: Table): boolean {
  if (table.stock.length) table.waste.push(...table.stock.splice(-Math.min(table.draw, table.stock.length)).reverse());
  else if (table.waste.length) table.stock = table.waste.splice(0).reverse();
  else return false;
  return true;
}

/** Where a single press should send a card: home first, then the most useful column. */
export function bestTarget(table: Table, card: Card): Pile | null {
  const picked = pickUp(table, card);
  if (!picked) return null;
  const { from, run } = picked;
  const home: Pile = { kind: 'home', i: suit(card) };
  if (from.kind !== 'home' && accepts(table, home, run)) return home;
  const options = table.columns.flatMap((column, i) => {
    const to: Pile = { kind: 'column', i };
    if ((from.kind === 'column' && from.i === i) || !accepts(table, to, run)) return [];
    // Moving a king from one empty column to another changes nothing.
    if (!column.cards.length && from.kind === 'column' && table.columns[from.i].cards[0] === card) return [];
    return [{ to, size: column.cards.length }];
  });
  return options.sort((a, b) => b.size - a.size)[0]?.to ?? null;
}

export const isWon = (table: Table) => table.homes.every((home) => home.length === 13);

/** The next card for the automatic finish, once nothing is hidden any more. */
export function autoCard(table: Table): Card | null {
  if (table.stock.length || table.waste.length || table.columns.some((column) => column.hidden)) return null;
  for (const { cards } of table.columns) {
    const card = cards.at(-1);
    if (card !== undefined && accepts(table, { kind: 'home', i: suit(card) }, [card])) return card;
  }
  return null;
}

export function isTable(value: unknown): value is Table {
  const table = value as Table | null;
  if (!table || !(table.draw === 1 || table.draw === 3) || !Array.isArray(table.homes) || !Array.isArray(table.columns)) return false;
  try {
    const all = [...table.stock, ...table.waste, ...table.homes.flat(), ...table.columns.flatMap((c) => c.cards)];
    return table.columns.length === 7 && table.homes.length === 4 && table.columns.every((c) => Number.isInteger(c.hidden)) &&
      all.length === 52 && new Set(all).size === 52 && all.every((c) => Number.isInteger(c) && c >= 0 && c < 52);
  } catch {
    return false;
  }
}
