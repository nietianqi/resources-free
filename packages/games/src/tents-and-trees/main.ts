import { gridGame } from '../puzzle/board.ts';
import { around, beside } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'cycle', counts: true, sizes: { easy: '6 × 6', medium: '8 × 8', hard: '10 × 10' },
  wrong(p, values) {
    const out = new Set<number>();
    values.forEach((v, i) => {
      if (v !== 1) return;
      if (around(i, p.w, p.h).some((n) => values[n] === 1) || !beside(i, p.w, p.h).some((n) => p.wall![n])) out.add(i);
    });
    return out;
  },
});
export const css = game.css;
export default game.default;
