import { gridGame } from '../puzzle/board.ts';
import { make, model } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'cycle', exact: true,
  *wrong(p, values) {
    for (const check of model(p.w).checks!) if (!check.ok(values)) yield* check.cells.filter((i) => values[i] >= 0);
  },
});
export const css = game.css;
export default game.default;
