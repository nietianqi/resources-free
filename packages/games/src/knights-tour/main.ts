import { sketch } from '../sketch/sketch.ts';
import { at, disc, join, path, poly, rect, stroke, text } from '../sketch/svg.ts';
import { finish, jumps, make, solved, step, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const KNIGHT = 'M-.26 .34h.52c0-.2-.02-.36 .02-.5c.03-.2-.1-.42-.34-.46l-.03-.1l-.09 .1c-.12 .06-.2 .2-.28 .32c-.05 .08 .02 .16 .1 .14l.14-.05c.02 .16-.04 .3-.04 .55z';
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size, p.size],
  open: (p) => [p.start],
  count: (p, s) => `${s.length}/${p.size ** 2}`,
  draw(p, s) {
    const spot = (i: number): [number, number] => [(i % p.size) + 0.5, Math.floor(i / p.size) + 0.5];
    const last = s.at(-1)!;
    const free = new Set(jumps(p.size, last).filter((i) => !s.includes(i)));
    return join(Array.from({ length: p.size ** 2 }, (_, i) => i), (i) => {
      const [x, y] = [i % p.size, Math.floor(i / p.size)];
      const k = s.indexOf(i);
      const light = (x + y) % 2 === 0;
      return rect(x, y, 1, 1, k >= 0 ? (light ? '#a8d5ba' : '#7fb896') : light ? '#f0dfc0' : '#b98a5e') + (k >= 0 && i !== last ? text(x + 0.5, y + 0.52, 0.38, k + 1, 'opacity=".7"') : '');
    }) + (s.length > 1 ? stroke(poly(s.map(spot)), '#1f5a3a', 0.05, 'stroke-opacity=".45" class="cheer"') : '') +
      join(free, (i) => disc(...spot(i), 0.13, '#1d6fb8', 'fill-opacity=".75"')) + at(...spot(last), path(KNIGHT, '#2b2721', 'stroke="#fff" stroke-width=".05" transform="translate(0 .13) scale(.82)"'));
  },
  act(p, s, touch) {
    const [x, y] = [Math.floor(touch.x), Math.floor(touch.y)];
    if (touch.phase !== 'up' || x < 0 || y < 0 || x >= p.size || y >= p.size) return null;
    return step(p, s, y * p.size + x);
  },
  hint(p, s) {
    for (let n = s.length; n > 0; n--) {
      const rest = finish(p.size, s.slice(0, n), 3000);
      if (rest) return [...s.slice(0, n), ...rest.slice(0, 1)];
    }
    return null;
  },
});
export const css = game.css;
export default game.default;
