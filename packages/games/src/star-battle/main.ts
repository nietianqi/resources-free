import { gridGame } from '../puzzle/board.ts';
import { around, cellsOfRegions, linesOf } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'cycle', sizes: { easy: '6 × 6 ★', medium: '8 × 8 ★', hard: '9 × 9 ★★' },
  wrong(p, values) {
    const out = new Set<number>();
    const stars = p.solution.filter((v) => v === 1).length / p.w;
    values.forEach((v, i) => v === 1 && around(i, p.w, p.h).some((n) => values[n] === 1) && out.add(i));
    for (const cells of [...linesOf(p.w), ...cellsOfRegions(p.region!)]) {
      const on = cells.filter((i) => values[i] === 1);
      if (on.length > stars) for (const i of on) out.add(i);
    }
    return out;
  },
  decorate: (p, _, cells) => cells.forEach((cell, i) => cell.style.setProperty('--cell', `hsl(${p.region![i] * 137} 60% 82%)`)),
});
export const css = game.css;
export default game.default;
