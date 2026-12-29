import { sketch } from '../sketch/sketch.ts';
import { at, COLORS, join, rect, sheet } from '../sketch/svg.ts';
import { fits, help, inTray, make, put, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

let held = -1;
/** Where the finger holds the shape, in squares of the board. */
let grip = [0, 0];
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.w + 0.4, p.tray + 0.4],
  open: (p) => p.start,
  count: (p, s) => `${[...p.shapes.keys()].filter((k) => !inTray(p, s, k)).length}/${p.shapes.length}`,
  draw(p, s, touch) {
    const shape = (k: number) => {
      const mine = touch?.far && k === held;
      const small = inTray(p, s, k) && !mine;
      const [x, y] = mine ? [touch.x - 0.2 - grip[0], touch.y - 0.2 - grip[1]] : [s[2 * k], s[2 * k + 1]];
      const color = COLORS[k % COLORS.length];
      const has = (a: number, b: number) => p.shapes[k].some(([c, d]) => c === a && d === b);
      const body = join(p.shapes[k], ([a, b]) => rect(a + 0.03, b + 0.03, has(a + 1, b) ? 1.02 : 0.94, 0.94, color, 0.08) + (has(a, b + 1) ? rect(a + 0.03, b + 0.5, 0.94, 0.9, color) : '') + rect(a + 0.14, b + 0.12, 0.72, 0.16, '#ffffff40', 0.08));
      return at(x, y, body, `class="glide${mine ? ' now' : ''}" data-k="${k}"`, small ? ' scale(.5)' : '');
    };
    const list = [...p.shapes.keys()];
    return `<g transform="translate(.2 .2)">${rect(-0.12, -0.12, p.w + 0.24, p.h + 0.24, '#4a4437', 0.15)}${sheet(p.w, p.h)}` +
      join(touch && held >= 0 ? [...list.filter((k) => k !== held), held] : list, shape) + '</g>';
  },
  act(p, s, touch) {
    const [x, y] = [touch.x - 0.2, touch.y - 0.2];
    if (touch.phase === 'down') {
      held = [...p.shapes.keys()].find((k) => {
        const scale = inTray(p, s, k) ? 0.5 : 1;
        const [a, b] = [(x - s[2 * k]) / scale, (y - s[2 * k + 1]) / scale];
        // In the tray a finger may miss a small shape by a little.
        const slack = scale < 1 ? 0.35 : 0;
        return p.shapes[k].some(([c, d]) => a >= c - slack && b >= d - slack && a < c + 1 + slack && b < d + 1 + slack);
      }) ?? -1;
      if (held >= 0) {
        const scale = inTray(p, s, held) ? 0.5 : 1;
        // A shape is held a little below its middle, so the finger does not hide it.
        grip = scale < 1 ? [(x - s[2 * held]) / scale, (y - s[2 * held + 1]) / scale + 0.4] : [x - s[2 * held], y - s[2 * held + 1]];
      }
      return null;
    }
    if (touch.phase !== 'up' || held < 0) return null;
    const k = held;
    const back = put(s, k, p.start[2 * k], p.start[2 * k + 1]);
    if (!touch.far) return inTray(p, s, k) ? null : back;
    const [a, b] = [Math.round(x - grip[0]), Math.round(y - grip[1])];
    if (fits(p, s, k, a, b)) return put(s, k, a, b);
    return y - grip[1] > p.h - 0.6 ? back : null;
  },
  hint: help,
});
export const css = game.css;
export default game.default;
