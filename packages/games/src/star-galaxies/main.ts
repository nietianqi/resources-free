import { beside } from '../puzzle/solver.ts';
import { sketch } from '../sketch/sketch.ts';
import { COLORS, disc, join, rect, sheet, stroke } from '../sketch/svg.ts';
import { areas, galaxy, make, right, solved, wall, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size, p.size],
  open: (p) => Array(2 * p.size ** 2).fill(0),
  count: (p, s) => `${areas(p, s).filter((area) => galaxy(p, area) >= 0).length}/${p.centers.length}`,
  draw(p, s) {
    const n = p.size;
    return sheet(n, n) +
      join(areas(p, s), (area) => {
        const own = galaxy(p, area);
        return own < 0 ? '' : join(area, (i) => rect(i % n, Math.floor(i / n), 1, 1, COLORS[own % COLORS.length], 0, 'class="cheer" fill-opacity=".45"'));
      }) +
      stroke(join(s, (v, e) => {
        if (v !== 1) return '';
        const i = e % (n * n);
        const [x, y] = [i % n, Math.floor(i / n)];
        return e < n * n ? `M${x + 1} ${y}v1` : `M${x} ${y + 1}h1`;
      }), 'var(--thick)', 0.1) +
      rect(0, 0, n, n, 'none', 0.05, 'stroke="var(--thick)" stroke-width=".1"') +
      join(p.centers, ([x, y]) => disc(x / 2, y / 2, 0.15, '#fff', 'stroke="#2b2721" stroke-width=".06"'));
  },
  act(p, s, touch) {
    const n = p.size;
    if (touch.phase === 'down') {
      const [x, y] = [touch.x, touch.y];
      const [dx, dy] = [x - Math.round(x), y - Math.round(y)];
      const lying = Math.abs(dy) < Math.abs(dx);
      const [cx, cy] = [Math.floor(x), Math.floor(y)];
      const [a, b] = lying ? [[cx, Math.round(y) - 1], [cx, Math.round(y)]] : [[Math.round(x) - 1, cy], [Math.round(x), cy]];
      if ([...a, ...b].some((v) => v < 0 || v >= n)) return null;
      const e = wall(n, a[1] * n + a[0], b[1] * n + b[0]);
      return s.map((v, i) => (i === e ? 1 - v : v));
    }
    return null;
  },
  hint(p, s, random) {
    const list: [number, number][] = [];
    p.solution.forEach((_, i) => beside(i, p.size, p.size).forEach((j) => j > i && s[wall(p.size, i, j)] !== right(p, i, j) && list.push([wall(p.size, i, j), right(p, i, j)])));
    const pick = list[Math.floor(random() * list.length)];
    return pick ? s.map((v, i) => (i === pick[0] ? pick[1] : v)) : null;
  },
});
export const css = game.css;
export default game.default;
