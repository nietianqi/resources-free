import { gridGame } from '../puzzle/board.ts';
import { around } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'cycle', sizes: { easy: '7 × 7', medium: '10 × 10', hard: '12 × 12' },
  status(p, values, board) {
    board.querySelectorAll<HTMLElement>('[data-i]').forEach((cell, i) => {
      if (p.clue![i] === null) return;
      const near = [i, ...around(i, p.w, p.h)].map((n) => values[n]);
      const on = near.filter((v) => v === 1).length;
      cell.classList.toggle('met', on === Number(p.clue![i]));
      cell.classList.toggle('over', on > Number(p.clue![i]) || on + near.filter((v) => v < 0).length < Number(p.clue![i]));
    });
  },
});
export const css = game.css;
export default game.default;
