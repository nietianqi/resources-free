import { guide } from '../sketch/search.ts';
import { sketch } from '../sketch/sketch.ts';
import { at, COLORS, join, rect, stroke } from '../sketch/svg.ts';
import { cellsOf, EXIT, make, reach, SIZE, solve, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

let held = -1;
const PAINT = ['#d8402f', ...COLORS.filter((c) => c !== '#d8402f')];
const car = (lying: boolean, long: number, color: string) => {
  const [w, h] = lying ? [long, 1] : [1, long];
  const glass = 'fill-opacity=".8"';
  return rect(0.07, 0.1, w - 0.14, h - 0.16, '#00000040', 0.2) + rect(0.07, 0.06, w - 0.14, h - 0.14, color, 0.2) +
    (lying ? rect(w * 0.6, 0.18, 0.24, 0.6, '#cfe6f2', 0.06, glass) + rect(w * 0.22, 0.2, 0.15, 0.56, '#cfe6f2', 0.05, glass) + rect(w - 0.15, 0.16, 0.07, 0.16, '#fff2b0') + rect(w - 0.15, 0.64, 0.07, 0.16, '#fff2b0')
      : rect(0.2, h * 0.27, 0.6, 0.24, '#cfe6f2', 0.06, glass) + rect(0.22, h * 0.7, 0.56, 0.15, '#cfe6f2', 0.05, glass) + rect(0.16, 0.08, 0.16, 0.07, '#fff2b0') + rect(0.68, 0.08, 0.16, 0.07, '#fff2b0'));
};
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: () => [SIZE + 1.1, SIZE + 0.6],
  open: (p) => p.start,
  draw(p, s, touch) {
    return `<g transform="translate(.3 .3)">${rect(-0.22, -0.22, SIZE + 0.44, SIZE + 0.44, '#59606b', 0.2)}${rect(0, 0, SIZE, SIZE, '#8b929c')}${rect(SIZE - 0.05, EXIT, 0.9, 1, '#8b929c')}` +
      stroke(join([1, 2, 3, 4, 5], (k) => `M${k} 0v${SIZE}M0 ${k}h${SIZE}`), '#a3a9b2', 0.025) + stroke(`M${SIZE + 0.12} ${EXIT + 0.5}h.42l-.16 -.16m.16 .16l-.16 .16`, '#ffe27a', 0.09) +
      join(p.cars, ({ lying, lane, long }, i) => at(lying ? s[i] + (i === 0 && s[0] === SIZE - long && !touch ? 0.55 : 0) : lane, lying ? lane : s[i], car(lying, long, PAINT[i % PAINT.length]))) + '</g>';
  },
  act(p, s, touch) {
    if (touch.phase === 'down') {
      const [x, y] = [Math.floor(touch.x - 0.3), Math.floor(touch.y - 0.3)];
      held = x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : p.cars.findIndex((c, i) => cellsOf(c, s[i]).includes(y * SIZE + x));
      return null;
    }
    if (held < 0 || touch.phase === 'up') return null;
    const [low, high] = reach(p.cars, touch.first, held);
    const want = Math.round(touch.first[held] + (p.cars[held].lying ? touch.x - touch.x0 : touch.y - touch.y0));
    return s.map((v, i) => (i === held ? Math.min(high, Math.max(low, want)) : v));
  },
  hint: guide(solve),
});
export const css = game.css;
export default game.default;
