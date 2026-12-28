import { gridGame } from '../puzzle/board.ts';
import { reach } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'cycle', sizes: { easy: '5 × 5', medium: '6 × 6', hard: '7 × 7' },
  wrong(p, values) {
    const out = new Set<number>();
    for (let i = 0; i < p.w * (p.h - 1); i++) {
      const square = [i, i + 1, i + p.w, i + p.w + 1];
      if (i % p.w < p.w - 1 && square.every((c) => values[c] === 1)) for (const c of square) out.add(c);
    }
    p.clue!.forEach((text, i) => {
      if (!text) return;
      const land = reach(i, (c) => values[c] === 0 || p.clue![c] !== null, p.w, p.h);
      if (land.size > Number(text)) for (const c of land) out.add(c);
    });
    return out;
  },
  decorate: (p, _, cells) => cells.forEach((cell, i) => cell.classList.toggle('head', p.clue![i] !== null)),
});
export const css = game.css;
export default game.default;
