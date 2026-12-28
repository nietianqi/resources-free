import { gridGame, repeats } from '../puzzle/board.ts';
import { cellsOfRegions, linesOf } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'digits', sizes: { easy: '6 × 6', medium: '7 × 7', hard: '9 × 9' },
  wrong: (p, values) => repeats([...linesOf(p.w), ...cellsOfRegions(p.region!)], values),
  decorate: (p, _, cells) => cells.forEach((cell, i) => cell.style.setProperty('--cell', `hsl(${p.region![i] * 40 + 20} 62% 91%)`)),
});
export const css = game.css;
export default game.default;
