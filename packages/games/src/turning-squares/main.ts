import { shortest } from '../sketch/search.ts';
import { sketch } from '../sketch/sketch.ts';
import { at, disc, join, rect, stroke, text } from '../sketch/svg.ts';
import { blockAt, make, rotate, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const HUES = ['#d8402f', '#e88a1a', '#d9b310', '#3a9a4a', '#2f7de0'];
const game = sketch<Puzzle>({
  make, solved, css: style, cross: false,
  size: (p) => [p.size + 0.3, p.size + 0.3],
  open: (p) => p.start,
  count: (p, s) => `${s.filter((v, i) => v === i + 1).length}/${p.size ** 2}`,
  draw(p, s, touch) {
    const n = p.size;
    const room = n - p.turn + 1;
    const hot = touch ? blockAt(p, touch.x0 - 0.15, touch.y0 - 0.15) : -1;
    return `<g transform="translate(.15 .15)">${rect(-0.12, -0.12, n + 0.24, n + 0.24, '#1b1f2c', 0.16)}` +
      join(Array.from({ length: n * n }, (_, i) => i + 1), (v) => {
        const i = s.indexOf(v);
        return at(i % n, Math.floor(i / n), rect(0.04, 0.04, 0.92, 0.92, HUES[Math.floor((v - 1) / n)], 0.13, 'class="cheer"') + text(0.5, 0.52, 0.46, v, `style="fill:#fff" opacity="${v === i + 1 ? 1 : 0.82}"`));
      }) +
      (hot >= 0 ? rect((hot % n) + 0.02, Math.floor(hot / n) + 0.02, p.turn - 0.04, p.turn - 0.04, 'none', 0.16, 'stroke="#fff" stroke-width=".07"') : '') +
      // The handles in the middle of every block that can turn.
      join(Array.from({ length: room * room }, (_, i) => i), (k) => {
        const [x, y] = [(k % room) + p.turn / 2, Math.floor(k / room) + p.turn / 2];
        return p.turn % 2 ? '' : disc(x, y, 0.15, '#fff', 'stroke="#1b1f2c" stroke-width=".04"') + stroke(`M${x - 0.07} ${y}a.07 .07 0 1 1 .07 .07`, '#1b1f2c', 0.03);
      }) + '</g>';
  },
  act(p, s, touch) {
    if (touch.phase !== 'up') return null;
    const [x, y] = [touch.x0 - 0.15, touch.y0 - 0.15];
    const block = blockAt(p, x, y);
    const [mx, my] = [(block % p.size) + p.turn / 2, Math.floor(block / p.size) + p.turn / 2];
    // A tap turns to the right, on the left half of the block to the left. A stroke turns the way it goes.
    const right = touch.far ? (x - mx) * (touch.y - touch.y0) - (y - my) * (touch.x - touch.x0) > 0 : x >= mx;
    return rotate(p, s, block, touch.cross ? !right : right);
  },
  hint(p, s) {
    const turns = (v: number[]) => {
      const out: number[][] = [];
      for (let y = 0; y <= p.size - p.turn; y++) for (let x = 0; x <= p.size - p.turn; x++) out.push(rotate(p, v, y * p.size + x, true), rotate(p, v, y * p.size + x, false));
      return out;
    };
    if (p.size === 3) return shortest(s, String, turns, (v) => solved(p, v), 400000)?.[0] ?? null;
    // On large boards the turns of the mixing are taken back. That works from the start and along that way.
    let now = p.start;
    for (const [block, right] of p.way) {
      const next = rotate(p, now, block, right);
      if (now.every((v, i) => v === s[i])) return next;
      now = next;
    }
    return p.start;
  },
});
export const css = game.css;
export default game.default;
