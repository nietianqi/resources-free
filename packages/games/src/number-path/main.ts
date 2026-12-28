import { gridGame } from '../puzzle/board.ts';
import { layer, middle } from '../puzzle/draw.ts';
import { around } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'path', sizes: { easy: '5 × 5', medium: '6 × 6', hard: '7 × 7' },
  wrong(p, values) {
    const out = new Set<number>();
    values.forEach((v, i) => {
      const next = values.indexOf(v + 1);
      if (v > 0 && next >= 0 && !around(i, p.w, p.h).includes(next)) out.add(i).add(next);
    });
    return out;
  },
  decorate(p, board, cells) {
    layer(board, p.w, p.h).innerHTML = '<path/>';
    p.solution.forEach((v, i) => cells[i].classList.toggle('end-point', v === 1 || v === p.solution.length));
  },
  status(p, values, board) {
    const path = values.map((v, i) => {
      const next = v > 0 ? values.indexOf(v + 1) : -1;
      return next >= 0 && around(i, p.w, p.h).includes(next) ? `M${middle(i, p.w)}L${middle(next, p.w)}` : '';
    });
    board.querySelector('.grid-layer path')!.setAttribute('d', path.join(''));
  },
});
export const css = game.css;
export default game.default;
