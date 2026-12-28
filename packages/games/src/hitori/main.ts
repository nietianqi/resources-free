import { gridGame } from '../puzzle/board.ts';
import { beside, linesOf } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'cycle', sizes: { easy: '5 × 5', medium: '6 × 6', hard: '8 × 8' },
  wrong(p, values) {
    const out = new Set<number>();
    values.forEach((v, i) => v === 1 && beside(i, p.w, p.h).some((n) => values[n] === 1) && out.add(i));
    // Two kept cells with the same number in one line.
    for (const line of linesOf(p.w)) for (const a of line) for (const b of line) if (a !== b && values[a] === 0 && values[b] === 0 && p.clue![a] === p.clue![b]) out.add(a);
    return out;
  },
});
export const css = game.css;
export default game.default;
