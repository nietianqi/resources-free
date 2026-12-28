import { gridGame, repeats } from '../puzzle/board.ts';
import { linesOf } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'digits', sizes: { easy: '4 × 4', medium: '5 × 5', hard: '6 × 6' },
  wrong(p, values) {
    const out = repeats(linesOf(p.w), values);
    for (const [a, b] of p.less!) if (values[a] > 0 && values[b] > 0 && values[a] >= values[b]) out.add(a).add(b);
    return out;
  },
});
export const css = game.css;
export default game.default;
