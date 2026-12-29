import { action } from '../action/action.ts';
import { at, circle, fade, line, oval, roundRect, shape, write } from '../action/paint.ts';
import { COLS, H, make, place, SHIP, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.lives, level: (s) => s.wave,
  draw(g, s, time) {
    fade(g, W, H, '#0b1026', '#1d1f4a', '#3a2357');
    for (let i = 0; i < 60; i++) circle(g, (i * 157) % W, (i * 89) % 490, 0.8 + (i % 3) * 0.4, `rgba(225,232,255,${0.3 + (i % 4) * 0.15})`);
    roundRect(g, 0, SHIP + 15, W, 40, 0, '#5a3f7a');
    roundRect(g, 0, SHIP + 15, W, 4, 0, '#8a67b0');
    s.rows.forEach((on, i) => {
      if (!on) return;
      const [x, y] = place(s, i);
      const row = Math.floor(i / COLS);
      const beat = s.frame % 2 ? 1 : -1;
      at(g, x, y, 0, 1, () => {
        if (row === 0) {
          // Jellyfish.
          for (const k of [-6, 0, 6]) line(g, '#ff7ab8', 2.5, [k, 3], [k + beat * 2, 11]);
          oval(g, 0, -1, 11, 8, '#ff7ab8');
          roundRect(g, -11, -1, 22, 5, 2, '#ff7ab8');
        } else if (row < 3) {
          // Beetle.
          for (const k of [-1, 1]) line(g, '#5fe0a8', 2.5, [k * 9, 0], [k * 14, beat * 5], [k * 12, 9]);
          oval(g, 0, 0, 12, 9, '#5fe0a8');
          for (const k of [-1, 1]) line(g, '#5fe0a8', 2, [k * 4, -7], [k * 7, -12]);
        } else {
          // Octopus.
          for (const k of [-9, -3, 3, 9]) line(g, '#ffc74a', 3, [k, 4], [k + beat * (k > 0 ? 2 : -2), 11]);
          roundRect(g, -13, -9, 26, 15, 7, '#ffc74a');
        }
        circle(g, -4, -1, 2.6, '#14182e');
        circle(g, 4, -1, 2.6, '#14182e');
      });
    });
    for (const k of s.shields) {
      const [x, y] = k.split(',').map(Number);
      roundRect(g, x, y, 6.2, 6.2, 0, '#4cc9f0');
    }
    if (s.saucer) at(g, s.saucer.x, 42, 0, 1, () => {
      oval(g, 0, -4, 10, 8, '#bfe9ff');
      oval(g, 0, 1, 21, 7, '#ff5d5d');
      for (const k of [-12, -4, 4, 12]) circle(g, k, 2, 2, Math.floor(time * 8 + k) % 2 ? '#fff3a8' : '#a8322b');
    });
    for (const b of s.bombs) line(g, '#ff9a5c', 3, [b.x - 2, b.y - 7], [b.x + 2, b.y - 3], [b.x - 2, b.y + 1], [b.x + 2, b.y + 5]);
    if (s.shot) roundRect(g, s.shot.x - 2, s.shot.y - 8, 4, 15, 2, '#eaffff');
    if (s.lives && (!s.safe || Math.floor(time * 10) % 2)) at(g, s.x, SHIP, 0, 1, () => {
      roundRect(g, -17, 0, 34, 12, 4, '#e8eefc');
      shape(g, '#e8eefc', [-9, 1], [-4, -9], [4, -9], [9, 1]);
      roundRect(g, -2.5, -16, 5, 9, 2, '#4cc9f0');
    });
    for (const b of s.booms) {
      if (b.text) write(g, b.text, b.x, b.y, 20, '#ffe27a');
      else for (let i = 0; i < 8; i++) circle(g, b.x + Math.cos(i * 0.785) * b.age * 46, b.y + Math.sin(i * 0.785) * b.age * 46, Math.max(0, 4 - b.age * 7), '#ffe27a');
    }
    if (s.end > 0 && s.lives) write(g, '★', W / 2, 260, 100, '#ffe27a');
  },
});

export default game.default;
export { css };
