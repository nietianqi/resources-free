import { gridGame, repeats } from '../puzzle/board.ts';
import { linesOf } from '../puzzle/solver.ts';
import { make, model } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'digits',
  wrong(p, values) {
    const out = repeats(linesOf(p.w), values);
    for (const check of model(p.w, [...p.top!, ...p.left!, ...p.right!, ...p.bottom!]).checks!) if (check.cells.every((i) => values[i] >= 0) && !check.ok(values)) for (const i of check.cells) out.add(i);
    return out;
  },
});
export const css = game.css;
export default game.default;
