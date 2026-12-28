import { h } from '@gp/game-sdk';
import { gridGame } from '../puzzle/board.ts';
import { LEVELS, make, shipsIn } from './logic.ts';
import style from './style.css?inline';

const shipsOf = (size: number) => Object.values(LEVELS).find((level) => level.size === size)!.ships;
const game = gridGame({
  make, css: style, input: 'cycle', counts: true, sizes: { easy: '6 × 6', medium: '8 × 8', hard: '10 × 10' },
  wrong(p, values) {
    const out = new Set<number>();
    values.forEach((v, i) => {
      if (v !== 1) return;
      for (const n of [i + p.w - 1, i + p.w + 1]) if (values[n] === 1 && Math.abs((n % p.w) - (i % p.w)) === 1) out.add(i).add(n);
    });
    return out;
  },
  status(p, values, board) {
    const found = shipsIn(values.map((v) => (v === 1 ? 1 : 0)), p.w);
    const list = shipsOf(p.w).map((length) => {
      const at = found.indexOf(length);
      if (at >= 0) found.splice(at, 1);
      return h('span', { class: at >= 0 ? 'found' : '' }, ...Array.from({ length }, () => h('i')));
    });
    const wrap = board.parentElement!;
    wrap.querySelector('.fleet')?.remove();
    wrap.append(h('div', { class: 'fleet' }, ...list));
    board.querySelectorAll<HTMLElement>('[data-i]').forEach((cell, i) => {
      const on = (n: number, inside: boolean) => inside && values[n] === 1;
      const x = i % p.w;
      cell.classList.toggle('w', on(i - 1, x > 0));
      cell.classList.toggle('e', on(i + 1, x < p.w - 1));
      cell.classList.toggle('n', on(i - p.w, i >= p.w));
      cell.classList.toggle('s', on(i + p.w, i < p.w * (p.h - 1)));
    });
  },
});
export const css = game.css;
export default game.default;
