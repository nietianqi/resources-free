import { shuffle, type Random } from '@gp/game-sdk';

/** 0 to 51. Suits are 0 spades, 1 hearts, 2 diamonds, 3 clubs. */
export type Card = number;
export interface Table { cells: (Card | null)[]; home: number[]; columns: Card[][] }
export type Place = { kind: 'cell' | 'home' | 'column'; at: number };

export const rank = (card: Card): number => card % 13;
export const suit = (card: Card): number => Math.floor(card / 13);
export const isRed = (card: Card): boolean => suit(card) === 1 || suit(card) === 2;

export function deal(random: Random): Table {
  const deck = shuffle([...Array(52).keys()], random);
  const columns: Card[][] = Array.from({ length: 8 }, () => []);
  deck.forEach((card, i) => columns[i % 8].push(card));
  return { cells: [null, null, null, null], home: [0, 0, 0, 0], columns };
}
export const follows = (upper: Card, lower: Card): boolean => rank(upper) === rank(lower) + 1 && isRed(upper) !== isRed(lower);
/** The card with everything on it, if colors take turns and ranks go down by one. */
export function pickUp(table: Table, card: Card): { from: Place; run: Card[] } | null {
  const cell = table.cells.indexOf(card);
  if (cell >= 0) return { from: { kind: 'cell', at: cell }, run: [card] };
  for (const [at, column] of table.columns.entries()) {
    const start = column.indexOf(card);
    if (start < 0) continue;
    const run = column.slice(start);
    return run.every((c, i) => !i || follows(run[i - 1], c)) ? { from: { kind: 'column', at }, run } : null;
  }
  return null;
}
/** Cards that can go together: one more than there are free cells, doubled for every empty column that is not the target. */
export function capacity(table: Table, to: number): number {
  const cells = table.cells.filter((card) => card === null).length;
  const empty = table.columns.filter((column, i) => !column.length && i !== to).length;
  return (cells + 1) * 2 ** empty;
}
export function canMove(table: Table, card: Card, to: Place): boolean {
  const picked = pickUp(table, card);
  if (!picked || (picked.from.kind === to.kind && picked.from.at === to.at)) return false;
  if (to.kind === 'cell') return picked.run.length === 1 && table.cells[to.at] === null;
  if (to.kind === 'home') return picked.run.length === 1 && suit(card) === to.at && table.home[to.at] === rank(card);
  const top = table.columns[to.at].at(-1);
  return picked.run.length <= capacity(table, to.at) && (top === undefined || follows(top, card));
}
export function move(table: Table, card: Card, to: Place): boolean {
  if (!canMove(table, card, to)) return false;
  const { from, run } = pickUp(table, card)!;
  if (from.kind === 'cell') table.cells[from.at] = null;
  else table.columns[from.at].length -= run.length;
  if (to.kind === 'cell') table.cells[to.at] = card;
  else if (to.kind === 'home') table.home[to.at]++;
  else table.columns[to.at].push(...run);
  return true;
}
const tops = (table: Table): Card[] => [...table.cells, ...table.columns.map((column) => column.at(-1) ?? null)].filter((card): card is Card => card !== null);
/** A card that no other card can still need below it goes home by itself. */
export function sendHome(table: Table): Card[] {
  const sent: Card[] = [];
  for (;;) {
    const card = tops(table).find((c) => {
      if (table.home[suit(c)] !== rank(c)) return false;
      const others = [0, 1, 2, 3].filter((s) => (s === 1 || s === 2) !== isRed(c));
      return rank(c) < 2 || others.every((s) => table.home[s] >= rank(c));
    });
    if (card === undefined) return sent;
    move(table, card, { kind: 'home', at: suit(card) });
    sent.push(card);
  }
}
export const isWon = (table: Table): boolean => table.home.every((count) => count === 13);

/** Home first, then a fitting card, an empty column, and a free cell at last. */
export function bestPlace(table: Table, card: Card): Place | null {
  const picked = pickUp(table, card);
  if (!picked) return null;
  const home: Place = { kind: 'home', at: suit(card) };
  if (canMove(table, card, home)) return home;
  const columns = table.columns.map((_, at): Place => ({ kind: 'column', at })).filter((to) => canMove(table, card, to));
  const fitting = columns.find((to) => table.columns[to.at].length);
  if (fitting) return fitting;
  const whole = picked.from.kind === 'column' && table.columns[picked.from.at].length === picked.run.length;
  if (columns.length && !whole) return columns[0];
  const cell = table.cells.indexOf(null);
  return picked.run.length === 1 && picked.from.kind === 'column' && cell >= 0 ? { kind: 'cell', at: cell } : null;
}
export const anyMove = (table: Table): boolean => table.cells.includes(null) || table.columns.some((column) => !column.length)
  || tops(table).some((card) => bestPlace(table, card) !== null);

const keyOf = (table: Table) => `${[...table.cells].sort().join()}|${table.columns.map((c) => c.join('.')).sort().join('|')}`;
const copy = (table: Table): Table => ({ cells: [...table.cells], home: [...table.home], columns: table.columns.map((c) => [...c]) });
/** Lower is closer to a finished game. */
function distance(table: Table): number {
  let score = (52 - table.home.reduce((a, b) => a + b, 0)) * 4 + table.cells.filter((c) => c !== null).length * 2;
  for (const column of table.columns) {
    if (!column.length) score -= 3;
    column.forEach((card, i) => {
      if (i && !follows(column[i - 1], card)) score += 2;
      // A low card buried under others has to be dug out first.
      const next = table.home[suit(card)];
      if (rank(card) - next < 2) score += (column.length - 1 - i) * 1.4;
    });
  }
  return score;
}
/** Searches for a way to the end, best-looking tables first. Null when none turns up within the limit. */
export function solve(start: Table, limit = 12_000): { card: Card; to: Place }[] | null {
  interface Node { table: Table; parent: Node | null; step: { card: Card; to: Place } | null; depth: number }
  const first = copy(start);
  sendHome(first);
  const buckets: Node[][] = [];
  const push = (node: Node) => {
    const at = Math.max(0, Math.round((distance(node.table) + node.depth * 0.15) * 2));
    (buckets[at] ??= []).push(node);
  };
  const seen = new Set([keyOf(first)]);
  push({ table: first, parent: null, step: null, depth: 0 });
  for (let count = 0; count < limit; count++) {
    const bucket = buckets.find((b) => b?.length);
    if (!bucket) return null;
    const node = bucket.pop()!;
    if (isWon(node.table)) {
      const steps = [];
      for (let n: Node | null = node; n?.step; n = n.parent) steps.unshift(n.step);
      return steps;
    }
    const { table } = node;
    const free = table.cells.indexOf(null);
    const empty = table.columns.findIndex((c) => !c.length);
    const cards = [...table.cells.filter((c): c is Card => c !== null), ...table.columns.flatMap((column) => {
      let from = column.length - 1;
      while (from > 0 && follows(column[from - 1], column[from])) from--;
      return column.slice(Math.max(0, from));
    })];
    for (const card of cards) {
      const places: Place[] = [{ kind: 'home', at: suit(card) }];
      table.columns.forEach((column, at) => { if (column.length || at === empty) places.push({ kind: 'column', at }); });
      if (free >= 0) places.push({ kind: 'cell', at: free });
      for (const to of places) {
        if (!canMove(table, card, to)) continue;
        const next = copy(table);
        move(next, card, to);
        sendHome(next);
        const key = keyOf(next);
        if (seen.has(key)) continue;
        seen.add(key);
        push({ table: next, parent: node, step: { card, to }, depth: node.depth + 1 });
      }
    }
  }
  return null;
}
/** Deals until a way to the end is known, so every game can be won. */
export function solvableDeal(random: Random): Table {
  for (;;) {
    const table = deal(random);
    // Giving up early and dealing again is quicker than a long search.
    if (solve(table, 3000)) return table;
  }
}
export function isTable(value: unknown): value is Table {
  const table = value as Table | null;
  if (!table || !Array.isArray(table.cells) || table.cells.length !== 4 || !Array.isArray(table.home) || table.home.length !== 4 || !Array.isArray(table.columns) || table.columns.length !== 8) return false;
  if (!table.columns.every(Array.isArray) || !table.home.every((n) => Number.isInteger(n) && n >= 0 && n <= 13)) return false;
  const all = [...table.cells.filter((c) => c !== null), ...table.columns.flat(), ...table.home.flatMap((n, s) => Array.from({ length: n }, (_, i) => s * 13 + i))];
  return all.length === 52 && new Set(all).size === 52 && all.every((c) => Number.isInteger(c) && c >= 0 && c < 52);
}
