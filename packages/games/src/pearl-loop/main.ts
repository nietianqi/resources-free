import { between, mend, nearest } from '../sketch/edges.ts';
import { sketch } from '../sketch/sketch.ts';
import { disc, join, sheet, stroke } from '../sketch/svg.ts';
import { grid, make, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style, cross: true,
  size: (p) => [p.size, p.size],
  open: (p) => p.solution.map(() => 0),
  draw(p, s) {
    const g = grid(p.size);
    const spot = (i: number): [number, number] => [(i % p.size) + 0.5, Math.floor(i / p.size) + 0.5];
    return sheet(p.size, p.size) +
      join(p.pearl, (kind, i) => (kind ? disc(...spot(i), 0.36, kind === 1 ? '#fff' : '#33302a', 'stroke="#33302a" stroke-width=".05"') : '')) +
      stroke(join(s, (v, e) => {
        const [x, y] = [0, 1].map((k) => (spot(g.ends[e][0])[k] + spot(g.ends[e][1])[k]) / 2);
        return v === 2 ? `M${x - 0.09} ${y - 0.09}l.18 .18m0 -.18l-.18 .18` : '';
      }), 'var(--soft)', 0.05) +
      stroke(join(s, (v, e) => (v === 1 ? `M${spot(g.ends[e][0]).join(' ')}L${spot(g.ends[e][1]).join(' ')}` : '')), 'var(--own)', 0.15, 'class="cheer" stroke-opacity=".85"');
  },
  act(p, s, touch) {
    const g = grid(p.size);
    const set = (e: number, to: number) => s.map((v, i) => (i === e ? to : v));
    if (touch.phase === 'up') {
      if (touch.far) return null;
      const e = nearest(g, touch.x - 0.5, touch.y - 0.5, 0.5);
      const mark = touch.cross ? 2 : 1;
      return e < 0 ? null : set(e, s[e] === mark ? 0 : mark);
    }
    if (touch.phase !== 'move' || !touch.far) return null;
    // A stroke draws lines between the squares it crosses. Going back over a line of the same stroke wipes it.
    const [x, y] = [Math.floor(touch.x), Math.floor(touch.y)];
    if (x < 0 || y < 0 || x >= p.size || y >= p.size) return null;
    const here = y * p.size + x;
    const from = Math.floor(touch.x0) + Math.floor(touch.y0) * p.size;
    const [head, erase] = pen.key === touch.first ? [pen.at, pen.erase] : [from, null];
    if (here === head) return null;
    const e = between(g, head, here);
    if (e < 0) {
      pen = { key: touch.first, at: here, erase };
      return null;
    }
    const wipe: boolean = erase ?? (touch.cross ? s[e] === 2 : s[e] === 1);
    pen = { key: touch.first, at: here, erase: wipe };
    if (Math.hypot(touch.x - x - 0.5, touch.y - y - 0.5) > 0.75) return null;
    return set(e, wipe ? 0 : touch.cross ? 2 : 1);
  },
  hint: (p, s, random) => mend(p.solution, s, random),
});
/** Where the stroke that is being drawn has got to. */
let pen: { key: number[] | null; at: number; erase: boolean | null } = { key: null, at: -1, erase: null };
export const css = game.css;
export default game.default;
