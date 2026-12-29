import { action } from '../action/action.ts';
import { at, circle, line, ring, roundRect, write } from '../action/paint.ts';
import { EDGE, H, HOLES, look, make, R, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const COLORS = ['#fdfdf8', '#f5c21b', '#2456c8', '#dc3327', '#5b2a92', '#f07a1d', '#1c8a4a', '#8a1f2b', '#1d1f24'];
const game = action<State>({
  width: W, height: H, make, step, css, levels: true, low: true, goal: (s) => s.balls.filter((b) => b.n && !b.in).length,
  draw(g, s) {
    roundRect(g, 0, 0, W, H, 16, '#6b3a1c');
    roundRect(g, 5, 5, W - 10, H - 10, 13, '#82481f');
    roundRect(g, EDGE - 9, EDGE - 9, W - 2 * EDGE + 18, H - 2 * EDGE + 18, 8, '#0f6a45');
    roundRect(g, EDGE, EDGE, W - 2 * EDGE, H - 2 * EDGE, 0, '#158a5a');
    line(g, '#ffffff30', 2, [EDGE, 480], [W - EDGE, 480]);
    circle(g, W / 2, 480, 3, '#ffffff50');
    for (const [x, y, r] of HOLES) circle(g, x, y, r, '#0b0d10');
    const white = s.balls[0];
    if (!s.moving && !white.in && !s.over) {
      const end = look(s);
      const [dx, dy] = [Math.cos(s.aim), Math.sin(s.aim)];
      g.setLineDash([7, 7]);
      line(g, '#ffffffb0', 2, [white.x, white.y], [end.x, end.y]);
      g.setLineDash([]);
      ring(g, end.x, end.y, R, '#ffffffc0', 2);
      if (end.ball) {
        const [nx, ny] = [(end.ball.x - end.x) / (2 * R), (end.ball.y - end.y) / (2 * R)];
        line(g, '#ffe27a', 2.5, [end.ball.x, end.ball.y], [end.ball.x + nx * 42, end.ball.y + ny * 42]);
      }
      const back = 18 + s.power * 60;
      line(g, '#e9c88f', 7, [white.x - dx * back, white.y - dy * back], [white.x - dx * (back + 190), white.y - dy * (back + 190)]);
      line(g, '#fff', 7, [white.x - dx * back, white.y - dy * back], [white.x - dx * (back + 6), white.y - dy * (back + 6)]);
      roundRect(g, 8, 220, 9, 200, 4, '#0005');
      roundRect(g, 8, 420 - 200 * s.power, 9, 200 * s.power, 4, s.power > 0.75 ? '#ff6b4a' : '#ffd23f');
    }
    for (const b of s.balls) {
      if (b.in) continue;
      circle(g, b.x + 2, b.y + 3, R, '#0004');
      const color = COLORS[b.n > 8 ? b.n - 8 : b.n];
      circle(g, b.x, b.y, R, b.n > 8 ? '#fdfdf8' : color);
      if (b.n > 8) at(g, b.x, b.y, 0, 1, () => roundRect(g, -R + 1, -5, 2 * R - 2, 10, 4, color));
      if (b.n) {
        circle(g, b.x, b.y, 5.4, '#fff');
        write(g, b.n, b.x, b.y + 0.5, 7.5, '#111');
      }
      circle(g, b.x - 4, b.y - 5, 2, '#ffffffb0');
    }
  },
});
export default game.default;
export { css };
