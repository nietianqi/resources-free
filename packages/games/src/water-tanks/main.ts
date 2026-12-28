import { gridGame } from '../puzzle/board.ts';
import { cellsOfRegions } from '../puzzle/solver.ts';
import { make } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'cycle', counts: true, sizes: { easy: '6 × 6', medium: '8 × 8', hard: '10 × 10' },
  wrong(p, values) {
    const out = new Set<number>();
    const row = (i: number) => Math.floor(i / p.w);
    // Only a cell that was ruled out can prove a mistake, because the rest may still be filled.
    for (const cells of cellsOfRegions(p.region!)) for (const a of cells) for (const b of cells) if (values[a] === 1 && values[b] === 0 && row(b) >= row(a)) out.add(a).add(b);
    return out;
  },
});
export const css = game.css;
export default game.default;
