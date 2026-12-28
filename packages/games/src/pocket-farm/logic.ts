import type { Random } from '@gp/game-sdk';

export type Crop = 'radish' | 'carrot' | 'corn' | 'pumpkin';
export const CROPS: Record<Crop, { seed: number; price: number; seconds: number }> = {
  radish: { seed: 2, price: 5, seconds: 6 },
  carrot: { seed: 5, price: 14, seconds: 14 },
  corn: { seed: 14, price: 40, seconds: 28 },
  pumpkin: { seed: 40, price: 112, seconds: 55 },
};
export const KINDS = Object.keys(CROPS) as Crop[];
export const SEASON = 300;
export const FIELDS = 16;
export const START_FIELDS = 6;
export const START_COINS = 20;
export const ORDER_BONUS = 1.75;
export interface Field { crop: Crop; left: number }
export interface Order { crop: Crop; count: number; pay: number }
export interface State { coins: number; time: number; open: number; fields: (Field | null)[]; barn: Record<Crop, number>; orders: Order[] }

export function create(random: Random): State {
  const s: State = { coins: START_COINS, time: SEASON, open: START_FIELDS, fields: Array(FIELDS).fill(null), barn: { radish: 0, carrot: 0, corn: 0, pumpkin: 0 }, orders: [] };
  while (s.orders.length < 3) s.orders.push(newOrder(s, random));
  return s;
}
/** Dearer crops are ordered later in the season, and never two orders for the same crop. */
export function newOrder(s: State, random: Random): Order {
  const known = SEASON - s.time < 25 ? 2 : SEASON - s.time < 75 ? 3 : 4;
  const free = KINDS.slice(0, Math.max(known, 3)).filter((crop) => !s.orders.some((order) => order.crop === crop));
  const crop = free[Math.floor(random() * free.length)];
  const count = (crop === 'pumpkin' ? 2 : 3) + Math.floor(random() * 4);
  return { crop, count, pay: Math.round(count * CROPS[crop].price * ORDER_BONUS) };
}
export const fieldPrice = (s: State): number => 15 + (s.open - START_FIELDS) * 12;

export function plant(s: State, i: number, crop: Crop): boolean {
  if (i >= s.open || s.fields[i] || s.coins < CROPS[crop].seed || s.time <= 0) return false;
  s.coins -= CROPS[crop].seed;
  s.fields[i] = { crop, left: CROPS[crop].seconds };
  return true;
}
export function harvest(s: State, i: number): Crop | null {
  const field = s.fields[i];
  if (!field || field.left > 0) return null;
  s.barn[field.crop]++;
  s.fields[i] = null;
  return field.crop;
}
export function openField(s: State): boolean {
  if (s.open >= FIELDS || s.coins < fieldPrice(s)) return false;
  s.coins -= fieldPrice(s);
  s.open++;
  return true;
}
export function deliver(s: State, i: number, random: Random): boolean {
  const { crop, count, pay } = s.orders[i];
  if (s.barn[crop] < count) return false;
  s.barn[crop] -= count;
  s.coins += pay;
  const others = s.orders.filter((_, n) => n !== i);
  s.orders[i] = newOrder({ ...s, orders: others }, random);
  return true;
}
export const barnValue = (s: State): number => KINDS.reduce((sum, crop) => sum + s.barn[crop] * CROPS[crop].price, 0);
export function sell(s: State, crop: Crop): number {
  const value = s.barn[crop] * CROPS[crop].price;
  s.barn[crop] = 0;
  s.coins += value;
  return value;
}
/** Returns true when the season ends. What lies in the barn is then sold at the normal price. */
export function step(s: State, dt: number): boolean {
  if (s.time <= 0) return false;
  s.time = Math.max(0, s.time - dt);
  for (const field of s.fields) if (field) field.left = Math.max(0, field.left - dt);
  if (s.time) return false;
  for (const crop of KINDS) sell(s, crop);
  return true;
}
