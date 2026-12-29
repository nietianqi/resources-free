import { action } from '../action/action.ts';
import { circle, fade, line, roundRect, write } from '../action/paint.ts';
import { H, LANES, make, step, TALL, W, WIDE, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css,
  draw(g, s, time) {
    fade(g, W, H, '#dfe9ff', '#fbe7f3');
    for (let i = 1; i < LANES; i++) line(g, '#a9b4d6', 1.5, [i * WIDE, 0], [i * WIDE, H]);
    for (const k of s.keys) {
      line(g, '#c3cce6', 1.2, [0, k.y], [W, k.y]);
      const x = k.lane * WIDE;
      if (k.hit) {
        roundRect(g, x + 1, k.y + 1, WIDE - 2, TALL - 2, 6, k.gold ? '#ffe9a8' : '#c5cbe0');
        if (k.hit < 0.3) {
          g.globalAlpha = 1 - k.hit / 0.3;
          circle(g, x + WIDE / 2, k.y + TALL / 2, 14 + k.hit * 130, '#6fa8ff');
          g.globalAlpha = 1;
        }
        continue;
      }
      roundRect(g, x + 1, k.y + 1, WIDE - 2, TALL - 2, 6, k.gold ? '#e09b16' : '#1a1e30');
      roundRect(g, x + 6, k.y + 6, WIDE - 12, 6, 3, k.gold ? '#ffd978' : '#3b4468');
      if (k.gold) write(g, '★', x + WIDE / 2, k.y + TALL / 2, 34);
    }
    if (s.bad && Math.floor(time * 9) % 2) roundRect(g, s.bad.lane * WIDE + 1, s.bad.y + 1, WIDE - 2, TALL - 2, 6, '#e5483c');
    if (!s.run) {
      const k = s.keys[0];
      write(g, '▶', k.lane * WIDE + WIDE / 2 + 2, k.y + TALL / 2, 36);
      ['D', 'F', 'J', 'K'].forEach((c, i) => write(g, c, (i + 0.5) * WIDE, H - 60, 24, '#7f8bb5'));
    } else write(g, s.score, W / 2, 52, 44, '#d6336c');
  },
});

export default game.default;
export { css };
