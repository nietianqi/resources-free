import { action } from '../action/action.ts';
import { circle, line, roundRect, write } from '../action/paint.ts';
import { CELL, COLS, GOAL, H, make, R, ROWS, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.lives, level: (s) => s.stage, goal: (s) => `${Math.round(s.part * 100)}/${GOAL * 100}%`,
  draw(g, s, time, pad) {
    roundRect(g, 0, 0, W, H, 0, s.hurt && Math.floor(time * 16) % 2 ? '#ffd9d2' : '#eef7f4');
    for (let x = 1; x < COLS; x++) line(g, '#d6e8e3', 1, [x * CELL, 0], [x * CELL, H]);
    for (let y = 1; y < ROWS; y++) line(g, '#d6e8e3', 1, [0, y * CELL], [W, y * CELL]);
    s.cells.forEach((c, i) => {
      if (!c) return;
      const [x, y] = [i % COLS, Math.floor(i / COLS)];
      roundRect(g, x * CELL, y * CELL, CELL, CELL, 0, (x + y) % 2 ? '#2a9d8f' : '#2ca596');
      if (y + 1 < ROWS && !s.cells[i + COLS]) roundRect(g, x * CELL, y * CELL + CELL - 4, CELL, 4, 0, '#1d7268');
    });
    for (const w of s.walls) for (const c of w.cells) roundRect(g, (c % COLS) * CELL + 1, Math.floor(c / COLS) * CELL + 1, CELL - 2, CELL - 2, 3, w.dx + w.dy < 0 ? '#e76f51' : '#3a86ff');
    if (pad.held) {
      const [dx, dy] = [Math.abs(pad.x - pad.x0), Math.abs(pad.y - pad.y0)];
      if (Math.max(dx, dy) > 14) {
        g.setLineDash([8, 8]);
        line(g, '#264653', 3, dx > dy ? [0, pad.y0] : [pad.x0, 0], dx > dy ? [W, pad.y0] : [pad.x0, H]);
        g.setLineDash([]);
      }
      circle(g, pad.x0, pad.y0, 7, '#264653');
    } else if (!s.walls.length) {
      const [x, y] = [(s.cx + 0.5) * CELL, (s.cy + 0.5) * CELL];
      line(g, '#264653', 3, s.flat ? [x - 17, y] : [x, y - 17], s.flat ? [x + 17, y] : [x, y + 17]);
      circle(g, x, y, 4, '#264653');
    }
    for (const b of s.balls) {
      circle(g, b.x + 1.5, b.y + 2, R, '#0003');
      circle(g, b.x, b.y, R, '#f4a226');
      circle(g, b.x - 2.5, b.y - 3, 2.6, '#fff0cc');
    }
    if (s.wait > 0) write(g, `${Math.round(s.part * 100)}%`, W / 2, H / 2, 80, '#e76f51');
  },
});

export default game.default;
export { css };
