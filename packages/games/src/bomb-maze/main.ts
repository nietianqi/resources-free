import { action } from '../action/action.ts';
import { at, circle, line, oval, roundRect, shape, write } from '../action/paint.ts';
import { CELL, COLS, H, make, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.lives, level: (s) => s.stage,
  draw(g, s, time) {
    const mid = (v: number) => (v + 0.5) * CELL;
    s.map.forEach((c, i) => {
      const [x, y] = [(i % COLS) * CELL, Math.floor(i / COLS) * CELL];
      roundRect(g, x, y, CELL, CELL, 0, ((i % COLS) + Math.floor(i / COLS)) % 2 ? '#8ccf7e' : '#96d888');
      const gift = s.gifts.get(i);
      if (!c && gift === 'door') {
        roundRect(g, x + 5, y + 2, CELL - 10, CELL - 2, 8, s.foes.length ? '#6b4a2b' : '#b9722d');
        roundRect(g, x + 9, y + 7, CELL - 18, CELL - 7, 6, s.foes.length ? '#4b321c' : '#ffe27a');
        circle(g, x + CELL - 13, y + 21, 2, '#fff');
      } else if (!c && gift) {
        roundRect(g, x + 4, y + 4, CELL - 8, CELL - 8, 7, '#fff');
        if (gift === 'bomb') circle(g, x + 18, y + 19, 8, '#23262e');
        else shape(g, '#ff7a2e', [x + 18, y + 8], [x + 26, y + 20], [x + 22, y + 28], [x + 14, y + 28], [x + 10, y + 20]);
        write(g, '+', x + 28, y + 11, 13, '#1a7f3c');
      }
      if (c === 1) {
        roundRect(g, x + 1, y + 1, CELL - 2, CELL - 2, 5, '#5b6b7d');
        roundRect(g, x + 3, y + 2, CELL - 6, CELL - 11, 4, '#8a9aac');
      } else if (c === 2) {
        roundRect(g, x + 2, y + 2, CELL - 4, CELL - 4, 4, '#a8692f');
        roundRect(g, x + 4, y + 4, CELL - 8, CELL - 8, 3, '#cf8d49');
        line(g, '#a8692f', 4, [x + 6, y + 6], [x + CELL - 6, y + CELL - 6]);
      }
    });
    for (const b of s.bombs) {
      const r = 12 + Math.sin(b.left * 12) * 1.6;
      circle(g, mid(b.x), mid(b.y) + 1, r, '#23262e');
      circle(g, mid(b.x) - 4, mid(b.y) - 4, 3, '#7d8794');
      line(g, '#c9a15c', 3, [mid(b.x) + 5, mid(b.y) - 9], [mid(b.x) + 9, mid(b.y) - 14]);
      circle(g, mid(b.x) + 10, mid(b.y) - 15, 3 + Math.sin(time * 40), '#ffb52e');
    }
    for (const [i, t] of s.fires) {
      const [x, y] = [mid(i % COLS), mid(Math.floor(i / COLS))];
      circle(g, x, y, 21 * Math.min(1, t * 5), '#ff8a2e');
      circle(g, x, y, 13 * Math.min(1, t * 5), '#fff0a0');
    }
    for (const f of s.foes) at(g, mid(f.x), mid(f.y), 0, 1, () => {
      const puff = Math.sin(time * 7 + f.tx) * 1.5;
      oval(g, 0, 2, 13 + puff, 13 - puff, '#a24bd1');
      for (const k of [-1, 1]) {
        shape(g, '#a24bd1', [k * 11, -5], [k * 13, -17], [k * 3, -10]);
        circle(g, k * 5 + f.dx, -1 + f.dy, 4, '#fff');
        circle(g, k * 5 + f.dx * 2, -1 + f.dy * 2, 2, '#22262e');
      }
      line(g, '#5e1f82', 2, [-4, 8], [0, 6], [4, 8]);
    });
    if (s.lives > 0 && (!s.safe || Math.floor(time * 9) % 2)) at(g, mid(s.me.x), mid(s.me.y), 0, 1, () => {
      const go = s.me.x !== s.me.tx || s.me.y !== s.me.ty ? Math.sin(time * 16) * 3 : 0;
      line(g, '#2456c8', 6, [-4, 8], [-5, 14 + go]);
      line(g, '#2456c8', 6, [4, 8], [5, 14 - go]);
      roundRect(g, -8, -2, 16, 13, 5, '#3f86f0');
      circle(g, 0, -7, 10.5, '#fff');
      roundRect(g, -7 + s.me.dx * 2, -11, 14, 8, 4, '#ffd9b8');
      circle(g, -3 + s.me.dx * 3, -7, 1.6, '#22262e');
      circle(g, 3 + s.me.dx * 3, -7, 1.6, '#22262e');
      circle(g, 0, -19, 3, '#ff5d8f');
    });
  },
});

export default game.default;
export { css };
