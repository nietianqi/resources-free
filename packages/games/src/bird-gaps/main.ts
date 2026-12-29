import { action } from '../action/action.ts';
import { at, circle, fade, line, oval, roundRect, shape } from '../action/paint.ts';
import { BIRD, FLOOR, H, make, middle, step, W, WIDTH, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css,
  draw(g, s, time) {
    fade(g, W, H, '#79cfe8', '#d9f3f0', '#fdf0cf');
    circle(g, 290, 90, 34, '#fff3b8');
    for (let i = 0; i < 5; i++) {
      const x = ((i * 97 - s.way * 0.12) % 470 + 470) % 470 - 60;
      oval(g, x, 90 + ((i * 53) % 150), 34, 13, '#ffffffb0');
      oval(g, x + 16, 82 + ((i * 53) % 150), 20, 14, '#ffffffb0');
    }
    for (let i = 0; i < 6; i++) {
      const x = ((i * 110 - s.way * 0.35) % 660 + 660) % 660 - 130;
      shape(g, i % 2 ? '#9fcf9a' : '#8bc08c', [x, FLOOR], [x + 75, 385 + (i % 3) * 24], [x + 160, FLOOR]);
    }
    for (const gate of s.gates) {
      const y = middle(gate);
      const [top, bottom] = [y - gate.gap / 2, y + gate.gap / 2];
      for (const [from, tall] of [[-20, top + 20], [bottom, FLOOR - bottom]]) {
        roundRect(g, gate.x + 5, from, WIDTH - 10, tall, 3, '#b0774a');
        roundRect(g, gate.x + 11, from, 9, tall, 3, '#cc9565');
        for (let k = from + 26; k < from + tall - 12; k += 34) roundRect(g, gate.x + 28, k, 17, 4, 2, '#8f5b35');
      }
      roundRect(g, gate.x, top - 18, WIDTH, 18, 6, '#4f9a48');
      roundRect(g, gate.x, bottom, WIDTH, 18, 6, '#4f9a48');
      roundRect(g, gate.x + 4, top - 15, WIDTH - 8, 5, 3, '#7cc46d');
      roundRect(g, gate.x + 4, bottom + 3, WIDTH - 8, 5, 3, '#7cc46d');
    }
    roundRect(g, 0, FLOOR, W, 60, 0, '#d9b878');
    roundRect(g, 0, FLOOR, W, 13, 0, '#6fb75c');
    for (let i = 0; i < 12; i++) roundRect(g, ((i * 36 - s.way) % 432 + 432) % 432 - 36, FLOOR + 4, 18, 5, 2, '#94d47e');
    at(g, BIRD, s.y, Math.max(-0.45, Math.min(1.1, s.vy / 480)), 1, () => {
      shape(g, '#d8552b', [-10, -2], [-27, -9], [-25, 4]);
      circle(g, 0, 0, 15, '#f2703a');
      oval(g, 2, 6, 10, 7, '#ffe0b5');
      shape(g, '#ffc52e', [12, -4], [25, 1], [12, 5]);
      circle(g, 6, -5, 4.6, '#fff');
      circle(g, 7.4, -5, 2.2, '#20242c');
      const wing = Math.sin(time * (s.vy < 0 ? 34 : 13)) * 8;
      shape(g, '#c4471f', [-9, -1], [5, 0], [-6, 4 + wing]);
      line(g, '#c4471f', 3, [-9, -1], [-6, 4 + wing]);
    });
  },
});
export default game.default;
export { css };
