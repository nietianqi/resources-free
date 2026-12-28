import type { Random } from '@gp/game-sdk';

export type Kind = 'mole' | 'gold' | 'hedgehog';
export const HOLES = 9;
/** Seconds in one run. */
export const LENGTH = 45;
export const POINTS: Record<Kind, number> = { mole: 10, gold: 30, hedgehog: -20 };
export interface Guest { kind: Kind; hole: number; left: number; hit: boolean }
export interface State { time: number; score: number; guests: Guest[]; next: number; row: number }
export const create = (): State => ({ time: LENGTH, score: 0, guests: [], next: 0.4, row: 0 });
/** 0 at the start, 1 at the end. */
const progress = (s: State) => 1 - s.time / LENGTH;
export const stay = (s: State): number => 1.35 - progress(s) * 0.65;
export function step(s: State, dt: number, random: Random): 'over' | null {
  if (s.time <= 0) return null;
  s.time = Math.max(0, s.time - dt);
  s.next -= dt;
  for (const guest of s.guests) guest.left -= dt;
  s.guests = s.guests.filter((guest) => guest.left > 0);
  if (s.next <= 0) {
    s.next = 0.75 - progress(s) * 0.4 + random() * 0.25;
    const free = Array.from({ length: HOLES }, (_, i) => i).filter((hole) => !s.guests.some((guest) => guest.hole === hole));
    if (free.length > 3) {
      const dice = random();
      s.guests.push({ kind: dice < 0.18 ? 'hedgehog' : dice < 0.28 ? 'gold' : 'mole', hole: free[Math.floor(random() * free.length)], left: stay(s), hit: false });
    }
  }
  return s.time <= 0 ? 'over' : null;
}
/** Every fifth mole in a row brings ten extra. An empty hole or a hedgehog ends the row. */
export function tap(s: State, hole: number): { kind: Kind; points: number } | null {
  const guest = s.guests.find((g) => g.hole === hole && !g.hit);
  if (!guest) {
    s.row = 0;
    return null;
  }
  guest.hit = true;
  guest.left = Math.min(guest.left, 0.3);
  s.row = guest.kind === 'hedgehog' ? 0 : s.row + 1;
  const points = POINTS[guest.kind] + (s.row && s.row % 5 === 0 ? 10 : 0);
  s.score = Math.max(0, s.score + points);
  return { kind: guest.kind, points };
}
