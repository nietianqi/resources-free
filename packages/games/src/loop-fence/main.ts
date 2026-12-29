import { mend, nearest } from '../sketch/edges.ts';
import { sketch } from '../sketch/sketch.ts';
import { disc, join, rect, stroke, text } from '../sketch/svg.ts';
import { grid, make, sides, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style, cross: true,
  size: (p) => [p.size + 1, p.size + 1],
  open: (p) => p.solution.map(() => 0),
  draw(p, s) {
    const g = grid(p.size);
    const line = (e: number) => {
      const [a, b] = g.ends[e];
      return `M${(a % g.w) + 0.5} ${Math.floor(a / g.w) + 0.5}L${(b % g.w) + 0.5} ${Math.floor(b / g.w) + 0.5}`;
    };
    const cross = (e: number) => {
      const [a, b] = g.ends[e];
      const [x, y] = [((a % g.w) + (b % g.w)) / 2 + 0.5, (Math.floor(a / g.w) + Math.floor(b / g.w)) / 2 + 0.5];
      return `M${x - 0.08} ${y - 0.08}l.16 .16m0 -.16l-.16 .16`;
    };
    return rect(0.15, 0.15, p.size + 0.7, p.size + 0.7, 'var(--paper)', 0.2) +
      stroke(join(g.ends, (_, e) => line(e)), 'var(--line)', 0.02) +
      join(p.clue, (n, i) => {
        const drawn = sides(g, i).filter((e) => s[e] === 1).length;
        return n === null ? '' : text((i % p.size) + 1, Math.floor(i / p.size) + 1, 0.52, n, `class="${drawn === n ? 'met' : drawn > n ? 'over' : ''}"`);
      }) +
      stroke(join(s, (v, e) => (v === 2 ? cross(e) : '')), 'var(--soft)', 0.04) +
      stroke(join(s, (v, e) => (v === 1 ? line(e) : '')), 'var(--own)', 0.12, 'class="cheer"') +
      join(g.of, (_, i) => disc((i % g.w) + 0.5, Math.floor(i / g.w) + 0.5, 0.07, 'var(--dark)'));
  },
  act(p, s, touch) {
    if (touch.phase !== 'down') return null;
    const e = nearest(grid(p.size), touch.x - 0.5, touch.y - 0.5, 0.5);
    if (e < 0) return null;
    const mark = touch.cross ? 2 : 1;
    return s.map((v, i) => (i === e ? (v === mark ? 0 : mark) : v));
  },
  hint: (p, s, random) => mend(p.solution, s, random),
});
export const css = game.css;
export default game.default;
