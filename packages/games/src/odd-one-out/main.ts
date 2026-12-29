import { desk } from '../desk/desk.ts';
import { box, clock, lives, tap } from '../desk/part.ts';
import { act, HEARTS, make, SECONDS, tick, type State } from './logic.ts';
import style from './style.css?inline';

const game = desk<State>({
  width: 360, height: 460, make, act, tick, css: style, timed: true,
  view(s) {
    const color = (odd: boolean) => `background:hsl(${s.hue} ${s.sat}% ${s.light + (odd ? s.way * s.gap : 0)}%)`;
    return [
      lives(s.hearts, HEARTS),
      clock(s.left / SECONDS),
      box('grid', Array.from({ length: s.size * s.size }, (_, i) => tap(`t${i}`, s.wrong === i ? '✕' : '', `shade${s.over && i === s.odd ? ' here' : ''}`, { style: color(i === s.odd), off: s.over, label: `${Math.floor(i / s.size) + 1}, ${(i % s.size) + 1}` })), { style: `grid-template-columns:repeat(${s.size},1fr);gap:${Math.max(4, 14 - s.size * 1.5)}px` }),
    ];
  },
});

export default game.default;
export const { css } = game;
