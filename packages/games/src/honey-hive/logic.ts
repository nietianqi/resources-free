/** What makes honey, from cheap to dear. Income is honey per second for one. */
export const MAKERS = [
  { id: 'bee', cost: 15, income: 0.2 },
  { id: 'flower', cost: 110, income: 1.2 },
  { id: 'hive', cost: 1_200, income: 9 },
  { id: 'orchard', cost: 13_000, income: 56 },
  { id: 'press', cost: 140_000, income: 330 },
  { id: 'shop', cost: 1_600_000, income: 2_000 },
  { id: 'valley', cost: 22_000_000, income: 13_000 },
] as const;
export type MakerId = (typeof MAKERS)[number]['id'];
export const GROWTH = 1.15;
export const DOUBLE_AT = 25;
export const AWAY_HOURS = 8;
export const AWAY_SHARE = 0.5;
export const BLOOM_SECONDS = 30;

export interface State { honey: number; total: number; owned: number[]; at: number }
export const create = (now: number): State => ({ honey: 0, total: 0, owned: MAKERS.map(() => 0), at: now });

export const priceOf = (s: State, i: number): number => Math.ceil(MAKERS[i].cost * GROWTH ** s.owned[i]);
/** Every 25 of a kind doubles what that kind makes. */
export const factor = (count: number): number => 2 ** Math.floor(count / DOUBLE_AT);
export const incomeOf = (s: State, i: number): number => MAKERS[i].income * s.owned[i] * factor(s.owned[i]);
export const income = (s: State): number => MAKERS.reduce((sum, _, i) => sum + incomeOf(s, i), 0);
/** One tap brings 1 honey plus 4 % of a second's income. */
export const tapValue = (s: State): number => 1 + income(s) * 0.04;

export function gain(s: State, honey: number): void {
  s.honey += honey;
  s.total += honey;
}
export function buy(s: State, i: number): boolean {
  const price = priceOf(s, i);
  if (s.honey < price) return false;
  s.honey -= price;
  s.owned[i]++;
  return true;
}
/** Honey ever made that a level needs. Level 1 is the start, each further level takes three times as much. */
export const need = (level: number): number => (level <= 1 ? 0 : 50 * 3 ** (level - 2));
export function levelOf(s: State): number {
  let level = 1;
  while (s.total >= need(level + 1)) level++;
  return level;
}
/** Honey made while the page was closed: half the income, for 8 hours at most. */
export function away(s: State, now: number): number {
  const seconds = Math.min(AWAY_HOURS * 3600, Math.max(0, (now - s.at) / 1000));
  s.at = now;
  if (seconds < 60) return 0;
  const honey = income(s) * seconds * AWAY_SHARE;
  gain(s, honey);
  return honey;
}
export function isState(value: unknown): value is State {
  const s = value as State | null;
  return !!s && [s.honey, s.total, s.at].every((n) => Number.isFinite(n) && n >= 0) && Array.isArray(s.owned) && s.owned.length === MAKERS.length && s.owned.every((n) => Number.isInteger(n) && n >= 0);
}
