import { between, mend, nearest } from '../sketch/edges.ts';
import { sketch } from '../sketch/sketch.ts';
import { join, rect, sheet, stroke, text } from '../sketch/svg.ts';
import { grid, lineCounts, make, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size + 1.5, p.size + 1.4],
  open: (p) => p.solution.map((_, e) => (p.given.includes(e) ? 1 : 0)),
  draw(p, s) {
    const g = grid(p.size);
    const n = p.size;
    const spot = (i: number): [number, number] => [(i % n) + 1, Math.floor(i / n) + 1];
    const now = lineCounts(p, s);
    const label = (v: number, want: number) => `class="${v === want ? 'met' : v > want ? 'over' : 'side'}"`;
    // Squares with two ends get a rail, straight or bent. A single end gets half a rail.
    const rails = join(g.of, (list, i) => {
      const [x, y] = spot(i);
      const sides = list.filter((e) => s[e] === 1).map((e) => {
        const other = g.ends[e][0] === i ? g.ends[e][1] : g.ends[e][0];
        return [(spot(other)[0] - x) / 2, (spot(other)[1] - y) / 2];
      });
      if (i === p.from * n) sides.push([-0.5, 0]);
      if (i === (n - 1) * n + p.to) sides.push([0, 0.5]);
      if (sides.length === 2) return `M${x + 0.5 + sides[0][0]} ${y + 0.5 + sides[0][1]}Q${x + 0.5} ${y + 0.5} ${x + 0.5 + sides[1][0]} ${y + 0.5 + sides[1][1]}`;
      return join(sides, ([a, b]) => `M${x + 0.5} ${y + 0.5}l${a} ${b}`);
    });
    return `<g transform="translate(-.5 0)">${sheet(n, n, 1, 1)}${join(p.given, (e) => join(g.ends[e], (i) => rect(...spot(i), 1, 1, '#dfd3b4')))}` +
      stroke(`M.6 ${p.from + 1.5}h.4M${p.to + 1.5} ${n + 1}v.35`, '#6b4a2b', 0.5, 'stroke-dasharray=".08 .13" style="stroke-linecap:butt"') + stroke(`M.6 ${p.from + 1.5}h.4M${p.to + 1.5} ${n + 1}v.35`, '#e8eef2', 0.3) + stroke(`M.6 ${p.from + 1.5}h.4M${p.to + 1.5} ${n + 1}v.35`, '#6b4a2b', 0.2) +
      stroke(rails, '#8a5f38', 0.5, 'stroke-dasharray=".08 .13" style="stroke-linecap:butt"') + stroke(rails, '#4d5a63', 0.32) + stroke(rails, '#dfd3b4', 0.22) +
      stroke(join(s, (v, e) => {
        const [a, b] = g.ends[e].map(spot);
        return v === 2 ? `M${(a[0] + b[0]) / 2 + 0.42} ${(a[1] + b[1]) / 2 + 0.42}l.16 .16m0 -.16l-.16 .16` : '';
      }), 'var(--soft)', 0.05) +
      join(p.columns, (c, x) => text(x + 1.5, 0.55, 0.5, c, label(now.columns[x], c))) + join(p.rows, (c, y) => text(n + 1.45, y + 1.52, 0.5, c, label(now.rows[y], c))) + '</g>';
  },
  cross: true,
  act(p, s, touch) {
    const g = grid(p.size);
    const at = (x: number, y: number) => [Math.floor(x - 0.5), Math.floor(y - 1)];
    const inside = ([x, y]: number[]) => x >= 0 && y >= 0 && x < p.size && y < p.size;
    const set = (e: number, to: number) => (p.given.includes(e) ? null : s.map((v, i) => (i === e ? to : v)));
    if (touch.phase === 'down') {
      const cell = at(touch.x, touch.y);
      last = inside(cell) ? cell[1] * p.size + cell[0] : -1;
      wipe = null;
    }
    if (touch.phase === 'up' && !touch.far) {
      const e = nearest(g, touch.x - 1, touch.y - 1.5, 0.5);
      const mark = touch.cross ? 2 : 1;
      return e < 0 ? null : set(e, s[e] === mark ? 0 : mark);
    }
    if (touch.phase !== 'move' || !touch.far) return null;
    const cell = at(touch.x, touch.y);
    if (!inside(cell)) return null;
    const here = cell[1] * p.size + cell[0];
    if (here === last) return null;
    const e = last < 0 ? -1 : between(g, last, here);
    last = here;
    if (e < 0) return null;
    const mark = touch.cross ? 2 : 1;
    wipe ??= s[e] === mark;
    return set(e, wipe ? 0 : mark);
  },
  hint: (p, s, random) => mend(p.solution, s, random),
});
/** The stroke that is being drawn: the square it has reached and whether it wipes. */
let last = -1;
let wipe: boolean | null = null;
export const css = game.css;
export default game.default;
