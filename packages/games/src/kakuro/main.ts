import { h } from '@gp/game-sdk';
import { gridGame, repeats } from '../puzzle/board.ts';
import { LEVELS, make, runsOf } from './logic.ts';
import style from './style.css?inline';

const game = gridGame({
  make, css: style, input: 'digits', to: 9, sizes: { easy: `${LEVELS.easy.size} × ${LEVELS.easy.size}`, medium: `${LEVELS.medium.size} × ${LEVELS.medium.size}`, hard: `${LEVELS.hard.size} × ${LEVELS.hard.size}` },
  wrong(p, values) {
    const runs = runsOf(p.w, p.wall!.map((w) => w !== null));
    const out = repeats(runs.map((run) => run.cells), values);
    for (const { cells, head, down } of runs) {
      const goal = Number(p.wall![head]!.split('\\')[down ? 0 : 1]);
      const sum = cells.reduce((n, i) => n + Math.max(0, values[i]), 0);
      if (sum > goal || (sum < goal && cells.every((i) => values[i] > 0))) for (const i of cells) out.add(i);
    }
    return out;
  },
  decorate(p, _, cells) {
    p.wall!.forEach((wall, i) => {
      if (wall === null) return;
      const [down, across] = wall.split('\\');
      cells[i].querySelector('b')!.replaceWith(h('span', { class: 'down' }, down), h('span', { class: 'across' }, across));
      cells[i].classList.toggle('split', !!(down || across));
      cells[i].setAttribute('aria-label', [down && `↓ ${down}`, across && `→ ${across}`].filter(Boolean).join(' ') || '■');
    });
  },
});
export const css = game.css;
export default game.default;
