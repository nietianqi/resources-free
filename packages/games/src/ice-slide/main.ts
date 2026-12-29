import { sketch } from '../sketch/sketch.ts';
import { at, disc, join, path, poly, rect, stroke } from '../sketch/svg.ts';
import { go, make, solve, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const KEYS = [['ArrowUp', 'w', 'W'], ['ArrowRight', 'd', 'D'], ['ArrowDown', 's', 'S'], ['ArrowLeft', 'a', 'A']];
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size + 0.6, p.size + 0.6],
  open: (p) => [p.start],
  count: (p, s) => `${s.length - 1}/${p.steps}`,
  draw(p, s) {
    const n = p.size;
    const at2 = (i: number): [number, number] => [i % n, Math.floor(i / n)];
    const here = at2(s.at(-1)!);
    const goal = at2(p.goal);
    return `<g transform="translate(.3 .3)">${rect(-0.3, -0.3, n + 0.6, n + 0.6, '#5b7d99', 0.3)}${rect(0, 0, n, n, '#d9f1fb', 0.1)}` + join(Array.from({ length: n * n }, (_, i) => i).filter((i) => (at2(i)[0] + at2(i)[1]) % 2), (i) => rect(...at2(i), 1, 1, '#c8e8f6')) +
      (s.length > 1 ? stroke(poly(s.slice(-6).map((i) => [at2(i)[0] + 0.5, at2(i)[1] + 0.5])), '#8cc4de', 0.12) : '') +
      disc(goal[0] + 0.5, goal[1] + 0.5, 0.42, '#ffd75a') + stroke(`M${goal[0] + 0.38} ${goal[1] + 0.8}v-.62`, '#7a4d2a', 0.07) + path(`M${goal[0] + 0.4} ${goal[1] + 0.2}l.38 .15l-.38 .16z`, '#d8402f') +
      join(p.rocks, (i) => path(`M${at2(i)[0] + 0.08} ${at2(i)[1] + 0.86}l.08 -.5l.26 -.28l.3 .06l.2 .3l.02 .42z`, '#7c8b9b') + path(`M${at2(i)[0] + 0.16} ${at2(i)[1] + 0.36}l.26 -.28l.3 .06l.1 .15l-.3 .08l-.16 .14z`, '#fff')) +
      at(...here, disc(0.5, 0.56, 0.36, '#2b3440') + disc(0.5, 0.62, 0.24, '#fff') + disc(0.4, 0.38, 0.07, '#fff') + disc(0.6, 0.38, 0.07, '#fff') + disc(0.41, 0.39, 0.035, '#111') + disc(0.59, 0.39, 0.035, '#111') + path('M.43 .47h.14l-.07 .1z', '#ff9f1c'), 'class="glide"') + '</g>';
  },
  act(p, s, touch) {
    if (touch.phase !== 'up') return null;
    const [cx, cy] = [(s.at(-1)! % p.size) + 0.8, Math.floor(s.at(-1)! / p.size) + 0.8];
    // A swipe gives the direction. A tap goes towards the finger.
    const [dx, dy] = touch.far ? [touch.x - touch.x0, touch.y - touch.y0] : [touch.x - cx, touch.y - cy];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.4) return null;
    return go(p, s, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
  },
  key(p, s, key) {
    const dir = KEYS.findIndex((list) => list.includes(key));
    return dir < 0 ? null : (go(p, s, dir) ?? s);
  },
  hint(p, s) {
    const way = solve(p, s.at(-1)!);
    return way?.length ? [...s, way[0]] : null;
  },
});
export const css = game.css;
export default game.default;
