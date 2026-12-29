import { shuffle, type Random } from '@gp/game-sdk';
import type { Level } from '../sketch/sketch.ts';

/** The picture is 120 x 90. The pieces wait in the tray below it, up to `TRAY` lower. The state is x, y for each piece. */
export interface Puzzle { w: number; h: number; scene: number; /** 1 bulges right or down, -1 the other way: first between columns, then between rows. */ tabs: number[]; start: number[] }
export const LEVELS: Record<Level, { w: number; h: number }> = { easy: { w: 4, h: 3 }, medium: { w: 6, h: 4 }, hard: { w: 8, h: 6 } };
export const [WIDE, HIGH, TRAY] = [120, 90, 78];
export const home = (p: Puzzle, i: number): [number, number] => [((i % p.w) * WIDE) / p.w, (Math.floor(i / p.w) * HIGH) / p.h];
export function make(level: Level, random: Random): Puzzle {
  const { w, h } = LEVELS[level];
  const [pw, ph] = [WIDE / w, HIGH / h];
  // The tray has a few more places than pieces, so that they lie loosely.
  const across = w === 8 ? 10 : w === 6 ? 7 : 4;
  const down = Math.ceil((w * h) / across);
  const places = shuffle(Array.from({ length: across * down }, (_, i) => i), random);
  const start = Array.from({ length: w * h }, (_, i) => {
    const [gx, gy] = [(WIDE - pw * 1.1) / (across - 1), (TRAY - 8 - ph * 1.1) / Math.max(1, down - 1)];
    return [pw * 0.05 + (places[i] % across) * gx + (random() - 0.5) * 2, HIGH + 7 + Math.floor(places[i] / across) * gy + (random() - 0.5) * 2];
  }).flat().map((v) => Math.round(v * 10) / 10);
  return { w, h, scene: Math.floor(random() * 6), tabs: Array.from({ length: 2 * w * h }, () => (random() < 0.5 ? 1 : -1)), start };
}
export const placed = (p: Puzzle, s: number[], i: number): boolean => {
  const [x, y] = home(p, i);
  return s[2 * i] === x && s[2 * i + 1] === y;
};
export const solved = (p: Puzzle, s: number[]): boolean => Array.from({ length: p.w * p.h }, (_, i) => i).every((i) => placed(p, s, i));
/** The outline of a piece, with its top left corner at 0, 0. */
export function outline(p: Puzzle, i: number): string {
  const [pw, ph] = [WIDE / p.w, HIGH / p.h];
  const [x, y] = [i % p.w, Math.floor(i / p.w)];
  const r = Math.min(pw, ph) * 0.13;
  const n = p.w * p.h;
  const out = [`M0 0`];
  // Each side is a straight line with a round knob in the middle that bulges out or in.
  const side = (dx: number, dy: number, long: number, bulge: number) => {
    if (bulge) {
      const flat = (long - 1.4 * r) / 2;
      const [nx, ny] = [dy * bulge, -dx * bulge];
      out.push(`l${dx * flat} ${dy * flat}`, `l${nx * r * 0.4} ${ny * r * 0.4}`, `a${r} ${r} 0 1 ${bulge > 0 ? 1 : 0} ${dx * 1.4 * r} ${dy * 1.4 * r}`, `l${-nx * r * 0.4} ${-ny * r * 0.4}`, `l${dx * flat} ${dy * flat}`);
    } else out.push(`l${dx * long} ${dy * long}`);
  };
  side(1, 0, pw, y ? -p.tabs[n + i - p.w] : 0);
  side(0, 1, ph, x < p.w - 1 ? p.tabs[i] : 0);
  side(-1, 0, pw, y < p.h - 1 ? p.tabs[n + i] : 0);
  side(0, -1, ph, x ? -p.tabs[i - 1] : 0);
  return `${out.join('')}z`;
}
