import { shortest } from '../sketch/search.ts';
import { sketch, type Touch } from '../sketch/sketch.ts';
import { join, rect } from '../sketch/svg.ts';
import { make, push, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const PAINT = ['#d8402f', '#f0b21e', '#3a9a4a', '#2f7de0', '#8a4fd0'];
/** Whether the finger pushes a row or a column. It is settled by the first bit of the way. */
let row: boolean | null = null;
const line = (p: Puzzle, touch: Touch) => Math.min(p.size - 1, Math.max(0, Math.floor((row ? touch.y0 : touch.x0) - 0.15)));
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size + 0.3, p.size + 0.3],
  open: (p) => p.start,
  draw(p, s, touch) {
    const n = p.size;
    const tile = (x: number, y: number, v: number) => rect(x + 0.04, y + 0.04, 0.92, 0.92, PAINT[v], 0.16, 'class="cheer"') + rect(x + 0.14, y + 0.12, 0.72, 0.16, '#ffffff40', 0.08);
    const active = touch?.far && row !== null;
    const on = active ? line(p, touch) : -1;
    const by = active ? (row ? touch.x - touch.x0 : touch.y - touch.y0) : 0;
    return `<defs><clipPath id="rs">${rect(0, 0, n, n, '#000')}</clipPath></defs><g transform="translate(.15 .15)">${rect(-0.12, -0.12, n + 0.24, n + 0.24, '#241c33', 0.18)}<g clip-path="url(#rs)">` +
      join(s, (v, i) => {
        const [x, y] = [i % n, Math.floor(i / n)];
        if ((row ? y : x) !== on) return tile(x, y, v);
        // A pushed line comes in again on the other side.
        const at = ((((row ? x : y) + by) % n) + n) % n;
        return join(at > n - 1 ? [at, at - n] : [at], (k) => (row ? tile(k, y, v) : tile(x, k, v)));
      }) + '</g></g>';
  },
  act(p, _, touch) {
    if (touch.phase === 'down') row = null;
    if (touch.far && row === null) row = Math.abs(touch.x - touch.x0) > Math.abs(touch.y - touch.y0);
    if (touch.phase !== 'up' || row === null) return null;
    return push(p.size, touch.first, row, line(p, touch), Math.round(row ? touch.x - touch.x0 : touch.y - touch.y0));
  },
  hint(p, s) {
    const next = (v: number[]) => Array.from({ length: p.size }, (_, k) => k).flatMap((k) => [true, false].flatMap((r) => Array.from({ length: p.size - 1 }, (__, b) => push(p.size, v, r, k, b + 1))));
    if (p.size === 3) return shortest(s, String, next, (v) => solved(p, v))?.[0] ?? null;
    let now = p.start;
    for (const [r, k, by] of p.way) {
      const after = push(p.size, now, r, k, by);
      if (now.every((v, i) => v === s[i])) return after;
      now = after;
    }
    return shortest(s, String, next, (v) => solved(p, v), 3000)?.[0] ?? p.start;
  },
});
export const css = game.css;
export default game.default;
