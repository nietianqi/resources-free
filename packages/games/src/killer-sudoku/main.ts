import { gridGame, repeats } from '../puzzle/board.ts';
import { cellsOfRegions, linesOf } from '../puzzle/solver.ts';
import type { Level } from '../puzzle/types.ts';
import { boxes, LEVELS, make } from './logic.ts';
import style from './style.css?inline';

const levelOf = (size: number): Level => (size === LEVELS.easy.size ? 'easy' : 'medium');
const game = gridGame({
  make, css: style, input: 'digits', sizes: { easy: '6 × 6', medium: '9 × 9', hard: '9 × 9' },
  wrong(p, values) {
    const { size, boxW, boxH } = LEVELS[levelOf(p.w)];
    const cages = cellsOfRegions(p.region!);
    const out = repeats([...linesOf(size), ...boxes(size, boxW, boxH), ...cages], values);
    for (const cells of cages) {
      const sum = cells.reduce((n, i) => n + Math.max(0, values[i]), 0);
      const goal = Number(p.corner![cells[0]]);
      if (sum > goal || (sum < goal && cells.every((i) => values[i] > 0))) for (const i of cells) out.add(i);
    }
    return out;
  },
  decorate(p, _, cells) {
    const { size, boxW, boxH } = LEVELS[levelOf(p.w)];
    cells.forEach((cell, i) => {
      if (i % size && (i % size) % boxW === 0) cell.classList.add('box-l');
      if (i >= size && Math.floor(i / size) % boxH === 0) cell.classList.add('box-t');
    });
  },
});
export const css = game.css;
export default game.default;
