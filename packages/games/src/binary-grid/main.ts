import { gridGame } from '../puzzle/board.ts';
import { make, model } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'cycle', exact: true, sizes: { easy: '6 × 6', medium: '8 × 8', hard: '10 × 10' },
  *wrong(p, values) {
    for (const check of model(p.w).checks!) if (!check.ok(values)) yield* check.cells.filter((i) => values[i] >= 0);
  },
});
export const css = game.css;
export default game.default;
