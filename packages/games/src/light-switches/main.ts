import { sketch } from '../sketch/sketch.ts';
import { disc, join, rect } from '../sketch/svg.ts';
import { make, press, solve, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size + 0.2, p.size + 0.2],
  open: (p) => p.start,
  count: (_, s) => s.filter(Boolean).length,
  draw: (p, s) => rect(0, 0, p.size + 0.2, p.size + 0.2, '#0d1420', 0.2) + join(s, (v, i) => {
    const [x, y] = [(i % p.size) + 0.1, Math.floor(i / p.size) + 0.1];
    return rect(x + 0.05, y + 0.05, 0.9, 0.9, v ? '#ffd84a' : '#25324a', 0.18, `class="lamp" stroke="${v ? '#fff1b0' : '#31415f'}" stroke-width=".04"`) + disc(x + 0.5, y + 0.5, 0.2, v ? '#fff7d6' : '#1b2539', 'class="lamp"');
  }),
  act(p, s, touch) {
    const [x, y] = [Math.floor(touch.x - 0.1), Math.floor(touch.y - 0.1)];
    return touch.phase !== 'down' || x < 0 || y < 0 || x >= p.size || y >= p.size ? null : press(p.size, s, y * p.size + x);
  },
  hint(p, s) {
    const list = solve(p.size, s);
    return list?.length ? press(p.size, s, list[0]) : null;
  },
});
export const css = game.css;
export default game.default;
