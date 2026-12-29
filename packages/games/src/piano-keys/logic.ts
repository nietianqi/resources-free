import type { Random, SoundName } from '@gp/game-sdk';
import type { Pad } from '../action/action.ts';

export const [W, H, LANES, TALL] = [360, 600, 4, 150];
export const WIDE = W / LANES;
export interface Key { lane: number; y: number; hit: number; note: number; gold: boolean }
export interface State { score: number; over: boolean; noise: SoundName[]; keys: Key[]; run: boolean; at: number; end: number; bad: { lane: number; y: number } | null; back: number }
/** Own little melodies, as steps of a scale. */
const TUNES = [[1, 3, 5, 8, 5, 3, 4, 6, 9, 6, 4, 2, 3, 5, 8, 5], [5, 5, 6, 5, 8, 7, 5, 5, 6, 5, 9, 8, 3, 4, 5, 1], [8, 7, 6, 5, 6, 7, 8, 8, 6, 5, 4, 3, 4, 5, 6, 6], [1, 5, 3, 5, 2, 6, 4, 6, 3, 7, 5, 7, 4, 8, 6, 8]];
export const pace = (n: number): number => Math.min(860, 270 + n * 3.1);
const CODES = [['KeyD', 'Digit1'], ['KeyF', 'Digit2'], ['KeyJ', 'Digit3'], ['KeyK', 'Digit4']];
function add(s: State, y: number, random: Random): void {
  const last = s.keys.at(-1)?.lane ?? -1;
  let lane = Math.floor(random() * LANES);
  if (lane === last && random() < 0.7) lane = (lane + 1 + Math.floor(random() * 3)) % LANES;
  const tune = TUNES[Math.floor(s.at / 16) % TUNES.length];
  s.keys.push({ lane, y, hit: 0, note: tune[s.at % 16], gold: s.at > 0 && s.at % 25 === 0 });
  s.at++;
}
export function make(random: Random): State {
  const s: State = { score: 0, over: false, noise: [], keys: [], run: false, at: 0, end: 0, bad: null, back: 0 };
  for (let i = 0; i < 6; i++) add(s, H - 170 - TALL * (i + 1) + 20, random);
  return s;
}
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.end > 0) {
    s.end -= dt;
    // A key that slipped away comes back into view.
    if (s.back > 0) {
      const up = Math.min(s.back, 420 * dt);
      s.back -= up;
      for (const k of s.keys) k.y -= up;
      if (s.bad) s.bad.y -= up;
    }
    if (s.end <= 0) s.over = true;
    return;
  }
  const presses: [number, number | null][] = CODES.flatMap((codes, lane) => (codes.some((c) => pad.keys.includes(c)) ? [[lane, null] as [number, null]] : []));
  if (pad.tap) presses.push([Math.max(0, Math.min(LANES - 1, Math.floor(pad.x / WIDE))), pad.y]);
  for (const [lane, y] of presses) {
    const next = s.keys.find((k) => !k.hit);
    if (!next) continue;
    if (next.lane === lane && next.y + TALL > 0 && (y === null || (y > next.y - 40 && y < next.y + TALL + 40))) {
      next.hit = 0.001;
      s.run = true;
      s.score += next.gold ? 5 : 1;
      s.noise.push(`pad${next.note}` as SoundName);
      if (next.gold) s.noise.push('bonus');
    } else if (s.run) {
      // Fingers that come down on a key that was already played do no harm.
      if (y !== null && s.keys.some((k) => k.hit && k.lane === lane && y > k.y && y < k.y + TALL)) continue;
      s.bad = { lane, y: y === null ? next.y : Math.floor((y - next.y) / TALL) * TALL + next.y };
      s.end = 0.9;
      s.noise.push('lose');
      return;
    }
  }
  if (!s.run) return;
  const go = pace(s.at - 6) * dt;
  for (const k of s.keys) {
    k.y += go;
    if (k.hit) k.hit += dt;
  }
  if (s.keys[0].y > H) {
    if (!s.keys[0].hit) {
      s.bad = { lane: s.keys[0].lane, y: s.keys[0].y };
      s.back = TALL + 30;
      s.end = 1.1;
      s.noise.push('lose');
      return;
    }
    s.keys.shift();
  }
  while (s.keys.at(-1)!.y > -TALL) add(s, s.keys.at(-1)!.y - TALL, random);
}
