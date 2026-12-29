import { sketch } from '../sketch/sketch.ts';
import { disc, join, poly, rect, stroke } from '../sketch/svg.ts';
import { finish, make, solved, step, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.w, p.h],
  open: () => [],
  count: (p, s) => `${Math.max(0, s.length - 1)}/${p.lines.length}`,
  draw(p, s, touch) {
    const spot = (i: number): [number, number] => [(i % p.w) + 0.5, Math.floor(i / p.w) + 0.5];
    const points = [...new Set(p.lines.flat())];
    return rect(0.05, 0.05, p.w - 0.1, p.h - 0.1, '#fbf8f1', 0.15) + stroke(join(p.lines, ([a, b]) => `M${spot(a).join(' ')}L${spot(b).join(' ')}`), '#cfc7b5', 0.1) +
      (s.length > 1 ? stroke(poly(s.map(spot)), '#7a3fc0', 0.12, 'class="cheer"') : '') +
      (touch && s.length ? stroke(`M${spot(s.at(-1)!).join(' ')}L${touch.x} ${touch.y}`, '#7a3fc0', 0.05, 'stroke-opacity=".45"') : '') +
      join(points, (i) => disc(...spot(i), i === s.at(-1) ? 0.17 : 0.12, i === s.at(-1) ? '#ff9f1c' : i === s[0] ? '#2f9a3c' : '#4a4437', 'stroke="#fff" stroke-width=".04"'));
  },
  act(p, s, touch) {
    if (touch.phase === 'up') return null;
    const [x, y] = [Math.floor(touch.x), Math.floor(touch.y)];
    if (x < 0 || y < 0 || x >= p.w || y >= p.h || Math.hypot(touch.x - x - 0.5, touch.y - y - 0.5) > (touch.phase === 'down' ? 0.5 : 0.28)) return null;
    return s.at(-1) === y * p.w + x ? null : step(p, s, y * p.w + x);
  },
  hint(p, s) {
    // Back to the last point from which it still works out, then one line on.
    for (let n = s.length; n >= 0; n--) {
      const kept = s.slice(0, n);
      const rest = finish(p, kept);
      if (rest) return [...kept, ...rest.slice(0, n ? 1 : 2)];
    }
    return null;
  },
});
export const css = game.css;
export default game.default;
