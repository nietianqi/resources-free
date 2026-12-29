import type { Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const ROUNDS = 5;
export interface State extends Base { phase: 'ready' | 'wait' | 'go' | 'seen'; lamps: number; wait: number; ms: number; list: (number | null)[] }
export const make = (): State => ({ ...blank(), phase: 'ready', lamps: 0, wait: 0, ms: 0, list: [] });
/** A thousand points minus the milliseconds. A false start brings nothing. */
export const value = (ms: number | null): number => (ms === null ? 0 : Math.max(0, 1000 - ms));
export function act(s: State, name: string, random: Random): void {
  if (name !== 'press') return;
  if (s.phase === 'ready' || s.phase === 'seen') {
    Object.assign(s, { phase: 'wait', lamps: 0, ms: 0, wait: 2.4 + random() * 2.8 });
    return void s.noise.push('tap');
  }
  s.list.push(s.phase === 'go' ? Math.round(s.ms) : null);
  s.score += value(s.list.at(-1)!);
  s.noise.push(s.phase === 'go' ? 'score' : 'bad');
  s.phase = 'seen';
  s.over = s.list.length === ROUNDS;
}
export function tick(s: State, dt: number): boolean {
  if (s.phase === 'go') {
    s.ms += dt * 1000;
    return false;
  }
  if (s.phase !== 'wait') return false;
  s.wait -= dt;
  if (s.wait <= 0) {
    // The light changes with this picture, so time counts from here.
    s.phase = 'go';
    s.ms = 0;
    return true;
  }
  if (s.lamps >= 3) return false;
  const before = s.lamps;
  s.lamps = Math.min(3, s.lamps + dt / 0.55);
  if (Math.floor(before) === Math.floor(s.lamps)) return false;
  s.noise.push('move');
  return true;
}
