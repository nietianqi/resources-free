import { action } from '../action/action.ts';
import { at, circle, fade, fruit, line, oval, roundRect, shape, write } from '../action/paint.ts';
import { H, HALF, make, RIM, step, times, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.lives, level: (s) => `×${times(s.run)}`,
  draw(g, s, time) {
    fade(g, W, H, '#9fdcf0', '#e9f8d8');
    shape(g, '#a6d38a', [0, 470], [110, 400], [230, 450], [W, 395], [W, H], [0, H]);
    roundRect(g, 0, 500, W, 80, 0, '#7cbf5c');
    for (let i = 0; i < 26; i++) line(g, '#5da243', 2, [i * 15 + 3, 508 + (i % 4) * 13], [i * 15 + 6, 499 + (i % 4) * 13]);
    line(g, '#8a5a34', 26, [-14, 520], [2, 260], [-10, 60]);
    line(g, '#8a5a34', 26, [W + 14, 520], [W - 2, 260], [W + 10, 60]);
    for (let i = 0; i < 17; i++) circle(g, i * 25 - 8, 14 + ((i * 7) % 5) * 9, 36, ['#4f9e44', '#5fb052', '#438a3b'][i % 3]);
    for (const d of s.drops) {
      const x = d.x + Math.sin(d.turn * 2) * d.sway;
      if (d.kind === 30) at(g, x, d.y, Math.sin(d.turn * 5) * 0.12, 1, () => {
        for (const [y, w] of [[-14, 9], [-7, 15], [0, 18], [7, 16], [14, 10]]) oval(g, 0, y, w, 6, y % 14 ? '#d9a441' : '#b87f2a');
        circle(g, 0, 4, 5, '#4a2c12');
        for (let i = 0; i < 3; i++) {
          const a = time * 5 + i * 2.1;
          oval(g, Math.cos(a) * 26, Math.sin(a) * 18, 5, 3.4, '#22262e');
          oval(g, Math.cos(a) * 26 + 1, Math.sin(a) * 18, 1.5, 3.4, '#ffd23f');
        }
      });
      else if (d.kind === 20) {
        circle(g, x, d.y, 25 + Math.sin(time * 9) * 3, '#fff3a855');
        fruit(g, 8, x, d.y, 18, Math.sin(d.turn) * 0.3);
        write(g, '★', x, d.y + 1, 19, '#fff');
      } else fruit(g, d.kind, x, d.y, 17, Math.sin(d.turn * 1.3) * 0.4);
    }
    at(g, s.x + (s.stung ? Math.sin(time * 60) * 4 : 0), RIM, 0, 1, () => {
      for (let i = 0; i < Math.min(5, s.run); i++) fruit(g, (i * 3 + 5) % 11, -26 + i * 13, -3 - (i % 2) * 5, 11);
      shape(g, '#b9793a', [-HALF, 0], [HALF, 0], [HALF - 11, 44], [-HALF + 11, 44]);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) roundRect(g, -35 + c * 12 + r * 1.4 * (c < 3 ? 1 : -1), 5 + r * 10, 9, 7, 2, (r + c) % 2 ? '#d99a55' : '#a0642b');
      roundRect(g, -HALF - 5, -6, 2 * HALF + 10, 11, 5, '#8a5324');
    });
    for (const p of s.pops) write(g, p.text, p.x, p.y - p.age * 50, 25, p.text === '✕' ? '#d6322b' : '#2b6b1f');
  },
});

export default game.default;
export { css };
