import { action } from '../action/action.ts';
import { circle, line, ring, roundRect, write } from '../action/paint.ts';
import { CELL, COLS, H, make, ROWS, step, W, WINS, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, levels: true, streak: true, goal: () => WINS, level: (s) => s.wins.join(':'), detail: (s) => s.wins.join(' : '),
  draw(g, s, time) {
    roundRect(g, 0, 0, W, H, 0, '#0a1228');
    for (let x = 0; x <= COLS; x += 3) line(g, '#1a2a52', 1, [x * CELL, 0], [x * CELL, H]);
    for (let y = 0; y <= ROWS; y += 3) line(g, '#1a2a52', 1, [0, y * CELL], [W, y * CELL]);
    g.strokeStyle = '#3f5fa8';
    g.lineWidth = 4;
    g.strokeRect(2, 2, W - 4, H - 4);
    s.riders.forEach((r, i) => {
      const [a, b] = i ? ['#ff7a2e', '#ffe0b0'] : ['#1fc8ff', '#d5f7ff'];
      const way = r.trail.map((c): [number, number] => [((c % COLS) + 0.5) * CELL, (Math.floor(c / COLS) + 0.5) * CELL]);
      if (way.length > 1) {
        line(g, `${a}55`, 13, ...way);
        line(g, a, 7, ...way);
        line(g, b, 2.5, ...way);
      }
      const [x, y] = way.at(-1)!;
      circle(g, x, y, 8, b);
      circle(g, x, y, 5, a);
      if (r.dead) {
        const k = 1.1 - s.wait;
        ring(g, x, y, 8 + k * 60, `${a}${k < 0.9 ? 'cc' : '44'}`, 6);
        ring(g, x, y, 4 + k * 34, '#ffffffaa', 4);
      }
      if (s.ready > 0) ring(g, x, y, 14 + Math.sin(time * 9) * 4, b, 3);
    });
    if (s.ready > 0) write(g, s.wins.join(' : '), W / 2, H / 2, 56, '#d5e4ff');
  },
});

export default game.default;
export { css };
