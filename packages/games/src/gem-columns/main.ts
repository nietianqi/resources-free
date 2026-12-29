import { action } from '../action/action.ts';
import { at, circle, roundRect, shape } from '../action/paint.ts';
import { CELL, COLS, free, H, level, make, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const PAINT = [['', ''], ['#ff5a5f', '#ffb1ae'], ['#3fa7ff', '#b2dcff'], ['#46c46b', '#b9efc6'], ['#ffc52e', '#ffebae'], ['#b06cff', '#e2caff'], ['#ff8f3a', '#ffd5ae']];
const LEFT = 8;
const game = action<State>({
  width: W, height: H, make, step, css, level,
  draw(g, s, time) {
    roundRect(g, 0, 0, W, H, 0, '#241a3b');
    roundRect(g, LEFT, 0, COLS * CELL, H, 0, '#1a122c');
    for (let x = 0; x < COLS; x++) if (x % 2) roundRect(g, LEFT + x * CELL, 0, CELL, H, 0, '#ffffff0a');
    // Each colour has its own shape, so the gems can be told apart without colours.
    const gem = (c: number, x: number, y: number, k = 1) => at(g, x, y, 0, k, () => {
      const [dark, light] = PAINT[c];
      const n = [0, 4, 0, 6, 3, 8, 5][c];
      if (!n) circle(g, 0, 0, 16, dark);
      else shape(g, dark, ...Array.from({ length: n }, (_, i): [number, number] => [Math.sin((i * 2 * Math.PI) / n) * (n < 5 ? 19 : 17), (n === 3 ? 4 : 0) - Math.cos((i * 2 * Math.PI) / n) * (n < 5 ? 19 : 17)]));
      circle(g, -3, n === 3 ? 0 : -4, 5.5, light);
    });
    const spot = (x: number, y: number): [number, number] => [LEFT + (x + 0.5) * CELL, (y + 0.5) * CELL];
    s.cells.forEach((c, i) => {
      if (!c) return;
      const hit = s.flash.has(i);
      if (hit) roundRect(g, LEFT + (i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL, 6, `rgba(255,255,255,${0.35 + 0.3 * Math.sin(time * 30)})`);
      gem(c, ...spot(i % COLS, Math.floor(i / COLS)), hit ? 0.75 : 1);
    });
    const { x, y, gems } = s.piece;
    if (gems.length) {
      let to = Math.floor(y);
      while (free(s.cells, x, to + 1)) to++;
      if (to >= 0) roundRect(g, LEFT + x * CELL + 3, to * CELL + 3, CELL - 6, 3 * CELL - 6, 8, '#ffffff14');
      gems.forEach((c, k) => gem(c, ...spot(x, y + k)));
    }
    roundRect(g, LEFT + COLS * CELL + 16, 18, 60, 3 * CELL + 16, 12, '#ffffff12');
    s.next.forEach((c, k) => gem(c, LEFT + COLS * CELL + 46, 46 + k * CELL, 0.95));
  },
});
export default game.default;
export { css };
