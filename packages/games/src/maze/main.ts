import { sketch } from '../sketch/sketch.ts';
import { disc, join, path, poly, rect, stroke } from '../sketch/svg.ts';
import { free, make, near, solve, solved, walk, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const KEYS: Record<string, [number, number]> = { ArrowUp: [0, -1], w: [0, -1], ArrowRight: [1, 0], d: [1, 0], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0] };
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.w + 0.4, p.h + 0.4],
  open: (p) => [p.start],
  draw(p, s) {
    const { w, h } = p;
    const spot = (i: number): [number, number] => [(i % w) + 0.5, Math.floor(i / w) + 0.5];
    const walls = join(p.open, (v, i) => {
      const [x, y] = [i % w, Math.floor(i / w)];
      return (x < w - 1 && !(v & 1) ? `M${x + 1} ${y}v1` : '') + (y < h - 1 && !(v & 2) ? `M${x} ${y + 1}h1` : '');
    });
    const [gx, gy] = spot(p.goal);
    return `<g transform="translate(.2 .2)">${rect(0, 0, w, h, '#f6f1e2')}` + (s.length > 1 ? stroke(poly(s.map(spot)), '#f0a11e', 0.34, 'class="cheer"') : '') +
      disc(...spot(p.start), 0.24, '#2f9a3c') + path(`M${gx} ${gy - 0.36}l.1 .24l.26 .02l-.2 .17l.07 .26l-.23 -.14l-.23 .14l.07 -.26l-.2 -.17l.26 -.02z`, '#d8402f') +
      stroke(walls, '#2f4a3a', 0.14) + rect(0, 0, w, h, 'none', 0.05, 'stroke="#2f4a3a" stroke-width=".2"') + disc(...spot(s.at(-1)!), 0.32, '#1d6fb8', 'stroke="#fff" stroke-width=".07"') + '</g>';
  },
  act(p, s, touch) {
    if (touch.phase === 'up') return null;
    const [x, y] = [Math.floor(touch.x - 0.2), Math.floor(touch.y - 0.2)];
    if (x < 0 || y < 0 || x >= p.w || y >= p.h) return null;
    const to = y * p.w + x;
    const direct = walk(p, s, to);
    if (direct) return direct;
    // The finger may run ahead along a straight way.
    const at = s.at(-1)!;
    const step = to % p.w === at % p.w ? Math.sign(to - at) * p.w : Math.floor(to / p.w) === Math.floor(at / p.w) ? Math.sign(to - at) : 0;
    let out = s;
    for (let i = at; step && i !== to; i += step) {
      if (!free(p, i, i + step)) return null;
      out = walk(p, out, i + step) ?? out;
    }
    return step ? out : null;
  },
  key(p, s, key) {
    const dir = KEYS[key];
    if (!dir) return null;
    const at = s.at(-1)!;
    const to = at + dir[0] + dir[1] * p.w;
    return near(p, at).includes(to) ? walk(p, s, to) : s;
  },
  hint(p, s) {
    // Some steps along the right way, from where the way so far left it.
    let out = s;
    for (const to of solve(p, s.at(-1)!).slice(0, Math.ceil(p.w * 0.6))) out = walk(p, out, to) ?? out;
    return out;
  },
});
export const css = game.css;
export default game.default;
