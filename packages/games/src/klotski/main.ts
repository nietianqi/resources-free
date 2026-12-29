import { guide } from '../sketch/search.ts';
import { sketch } from '../sketch/sketch.ts';
import { at, disc, join, rect, stroke } from '../sketch/svg.ts';
import { cellsOf, H, make, move, solve, solved, STEPS, W, type Puzzle } from './logic.ts';
import style from './style.css?inline';

let held = -1;
/** Where the finger was when the block last moved. */
let [px, py] = [0, 0];
const block = (w: number, h: number, i: number) => {
  const color = w * h === 4 ? '#c8402c' : w * h === 1 ? '#e8c170' : w > h ? '#5b8c5a' : '#3f78a8';
  return rect(0.05, 0.08, w - 0.1, h - 0.11, '#0000003a', 0.14) + rect(0.05, 0.04, w - 0.1, h - 0.11, color, 0.14) + rect(0.13, 0.11, w - 0.26, h - 0.27, '#ffffff22', 0.1) +
    (i === 0 ? disc(1, 0.9, 0.42, '#f6d58b') + stroke('M.72 .62l.12 .2l.16 -.26l.16 .26l.12 -.2v.36h-.56z', '#8a2415', 0.05) + disc(0.86, 1.08, 0.045, '#8a2415') + disc(1.14, 1.08, 0.045, '#8a2415') : '');
};
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: () => [W + 0.6, H + 0.9],
  open: (p) => p.start,
  draw(p, s) {
    return `<g transform="translate(.3 .3)">${rect(-0.25, -0.25, W + 0.5, H + 0.5, '#6b4526', 0.15)}${rect(0, 0, W, H, '#2e1d10')}${rect(1, H, 2, 0.25, '#2e1d10')}` +
      stroke(`M2 ${H + 0.3}v.2l-.12 -.1m.12 .1l.12 -.1`, '#ffe27a', 0.06) +
      join(p.pieces, ({ w, h }, i) => at(s[i] % W, Math.floor(s[i] / W), block(w, h, i))) + '</g>';
  },
  act(p, s, touch) {
    if (touch.phase === 'down') {
      const [x, y] = [Math.floor(touch.x - 0.3), Math.floor(touch.y - 0.3)];
      held = x < 0 || y < 0 || x >= W || y >= H ? -1 : p.pieces.findIndex((piece, i) => cellsOf(piece, s[i]).includes(y * W + x));
      [px, py] = [touch.x, touch.y];
      return null;
    }
    if (held < 0) return null;
    if (touch.phase === 'up') {
      if (touch.far) return null;
      // A tap moves a block that has only one way to go.
      const ways = STEPS.map(([dx, dy]) => move(p.pieces, s, held, dx, dy)).filter((v) => v !== null);
      return ways.length === 1 ? ways[0] : null;
    }
    const [dx, dy] = [touch.x - px, touch.y - py];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.55) return null;
    const [sx, sy] = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    const next = move(p.pieces, s, held, sx, sy);
    if (next) [px, py] = [px + sx, py + sy];
    else if (sx) px = touch.x - sx * 0.55;
    else py = touch.y - sy * 0.55;
    return next;
  },
  hint: guide((p, s) => solve(p.pieces, s)),
});
export const css = game.css;
export default game.default;
