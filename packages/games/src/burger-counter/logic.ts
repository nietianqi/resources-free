import type { Random } from '@gp/game-sdk';

export type Layer = 'patty' | 'cheese' | 'salad' | 'tomato' | 'onion' | 'egg';
export const LAYERS: Layer[] = ['patty', 'cheese', 'salad', 'tomato', 'onion', 'egg'];
export const LIVES = 3;
export const SEATS = 3;
export const MAX_LAYERS = 6;
export interface Guest { order: Layer[]; patience: number; full: number; look: number; happy: number }
export interface State { seats: (Guest | null)[]; stack: Layer[]; lives: number; score: number; served: number; row: number; next: number; time: number }
export type Event = 'guest' | 'left' | 'lost' | null;

export const create = (): State => ({ seats: Array(SEATS).fill(null), stack: [], lives: LIVES, score: 0, served: 0, row: 0, next: 0.5, time: 0 });
/** New ingredients come in while the shift goes on. */
export const known = (served: number): number => Math.min(LAYERS.length, 3 + Math.floor(served / 4));
export const layersFor = (served: number): number => Math.min(MAX_LAYERS, 2 + Math.floor(served / 5));
export const patienceFor = (served: number, layers: number): number => Math.max(1, 24 - served * 0.3) + layers * 1.5;

export function orderFor(served: number, random: Random): Layer[] {
  const size = Math.max(1, layersFor(served) - Math.floor(random() * 2));
  const list: Layer[] = ['patty'];
  while (list.length < size) list.push(LAYERS[Math.floor(random() * known(served))]);
  // The patty may lie anywhere in the burger.
  const at = Math.floor(random() * list.length);
  [list[0], list[at]] = [list[at], list[0]];
  return list;
}
export function add(s: State, layer: Layer): boolean {
  if (s.stack.length >= MAX_LAYERS || LAYERS.indexOf(layer) >= known(s.served)) return false;
  s.stack.push(layer);
  return true;
}
export const payFor = (guest: Guest): number => 5 + guest.order.length * 5 + Math.round((10 * guest.patience) / guest.full);

/** Hands the burger to the guest who ordered exactly this one and has waited longest. A wrong burger costs every guest patience. */
export function serve(s: State): { seat: number; pay: number } | null {
  if (!s.stack.length) return null;
  const text = s.stack.join();
  s.stack = [];
  const seat = s.seats.map((guest, i) => ({ guest, i })).filter(({ guest }) => guest && !guest.happy && guest.order.join() === text)
    .sort((a, b) => a.guest!.patience - b.guest!.patience)[0]?.i ?? -1;
  if (seat < 0) {
    s.row = 0;
    for (const guest of s.seats) if (guest && !guest.happy) guest.patience -= 3;
    return null;
  }
  const guest = s.seats[seat]!;
  s.row++;
  s.served++;
  // From the third correct burger in a row on, each one brings 5 extra.
  const pay = payFor(guest) + (s.row >= 3 ? 5 : 0);
  s.score += pay;
  guest.happy = 0.9;
  return { seat, pay };
}
export function step(s: State, dt: number, random: Random): Event {
  let event: Event = null;
  s.time += dt;
  s.next -= dt;
  s.seats.forEach((guest, i) => {
    if (!guest) return;
    if (guest.happy) {
      guest.happy -= dt;
      if (guest.happy <= 0) s.seats[i] = null;
      return;
    }
    guest.patience -= dt;
    if (guest.patience > 0) return;
    s.seats[i] = null;
    s.lives--;
    s.row = 0;
    event = 'left';
  });
  const free = s.seats.flatMap((guest, i) => (guest ? [] : [i]));
  if (free.length === SEATS) s.next = Math.min(s.next, 0.5);
  if (s.next <= 0 && free.length) {
    const order = orderFor(s.served, random);
    const patience = patienceFor(s.served, order.length);
    s.seats[free[Math.floor(random() * free.length)]] = { order, patience, full: patience, look: Math.floor(random() * 6), happy: 0 };
    s.next = Math.max(2.4, 8 - s.served * 0.16);
    event ??= 'guest';
  }
  return s.lives <= 0 ? 'lost' : event;
}
