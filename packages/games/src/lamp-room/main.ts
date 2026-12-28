import { gridGame } from '../puzzle/board.ts';
import { beside } from '../puzzle/solver.ts';
import { beam, make } from './logic.ts';
import style from './style.css?inline';

const wallsOf = (wall: (string | null)[]) => wall.map((w) => w !== null);
const game = gridGame({
  make, css: style, input: 'cycle', sizes: { easy: '6 × 6', medium: '8 × 8', hard: '10 × 10' },
  wrong(p, values) {
    const out = new Set<number>();
    const walls = wallsOf(p.wall!);
    values.forEach((v, i) => v === 1 && beam(i, p.w, walls).some((c) => c !== i && values[c] === 1) && out.add(i));
    return out;
  },
  status(p, values, board) {
    const walls = wallsOf(p.wall!);
    const lit = new Set(values.flatMap((v, i) => (v === 1 ? beam(i, p.w, walls) : [])));
    board.querySelectorAll<HTMLElement>('[data-i]').forEach((cell, i) => {
      cell.classList.toggle('lit', lit.has(i));
      if (!walls[i] || !p.wall![i]!.trim()) return;
      const lamps = beside(i, p.w, p.h).filter((c) => values[c] === 1).length;
      cell.classList.toggle('met', lamps === Number(p.wall![i]));
      cell.classList.toggle('over', lamps > Number(p.wall![i]));
    });
  },
});
export const css = game.css;
export default game.default;
