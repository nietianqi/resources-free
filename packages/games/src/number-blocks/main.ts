import { gridGame, repeats } from '../puzzle/board.ts';
import { around, cellsOfRegions } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'digits', to: 5, sizes: { easy: '5 × 5', medium: '6 × 6', hard: '7 × 7' },
  wrong(p, values) {
    const blocks = cellsOfRegions(p.region!);
    const out = repeats(blocks, values);
    values.forEach((v, i) => {
      if (v > 0 && (v > blocks[p.region![i]].length || around(i, p.w, p.h).some((n) => values[n] === v))) out.add(i);
    });
    return out;
  },
});
export const css = game.css;
export default game.default;
