import { desk } from '../desk/desk.ts';
import { box, clock, tap } from '../desk/part.ts';
import { act, area, COLS, make, ROWS, SECONDS, sum, tick, type State } from './logic.ts';
import style from './style.css?inline';

const game = desk<State>({
  width: 360, height: 540, make, act, tick, css: style, timed: true, drag: true,
  stats: (s) => [['goal', COLS * ROWS]],
  view(s) {
    const held = s.from < 0 ? [] : area(s.from, s.to);
    const ten = sum(s, held) === 10;
    return [
      clock(s.left / SECONDS),
      box('grid', s.grid.map((n, i) => tap(`g${i}`, n || '', `fruit${n ? '' : ' none'}${held.includes(i) ? (ten ? ' ten' : ' held') : ''}`, { off: s.over, label: n ? String(n) : '–' }))),
    ];
  },
});

export default game.default;
export const { css } = game;
