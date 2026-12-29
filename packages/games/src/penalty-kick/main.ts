import { action } from '../action/action.ts';
import { at, circle, fade, line, oval, roundRect, shape, write } from '../action/paint.ts';
import { GOAL, H, make, SPOT, step, target, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.lives,
  draw(g, s, time) {
    fade(g, W, H, '#8fd3f2', '#c9ecf7');
    for (let i = 0; i < 90; i++) circle(g, (i * 37) % W, 58 + (i % 7) * 22, 8, ['#d9534f', '#f0ad4e', '#5b8def', '#f4f4f4', '#6cc070'][(i * 7) % 5]);
    roundRect(g, 0, 205, W, 26, 0, '#2d4f8a');
    for (let i = 0; i < 6; i++) roundRect(g, 0, 231 + i * 50, W, 50, 0, i % 2 ? '#4fae55' : '#58ba5e');
    line(g, '#ffffffc0', 4, [10, H], [70, 262], [330, 262], [390, H]);
    circle(g, W / 2, SPOT + 10, 5, '#ffffffc0');
    const { left, right, top, ground } = GOAL;
    roundRect(g, left, top, right - left, ground - top, 0, '#1b3a2b55');
    for (let x = left; x <= right; x += 14) line(g, '#ffffff55', 1, [x, top], [x + (200 - x) * 0.12, ground]);
    for (let y = top; y <= ground; y += 14) line(g, '#ffffff55', 1, [left, y], [right, y]);
    line(g, '#fff', 8, [left, ground], [left, top], [right, top], [right, ground]);
    // The keeper.
    const k = s.phase === 'fly' ? Math.min(1, s.t * 1.5) : s.phase === 'done' ? 1 : 0;
    const [kx, ky] = [W / 2 + (s.dive[0] - W / 2) * k + (k ? 0 : Math.sin(time * 3) * 9), 190 + (s.dive[1] - 190) * k];
    at(g, kx, ky, ((s.dive[0] - W / 2) / 92) * 1.2 * k, 1, () => {
      line(g, '#22303f', 10, [-7, 18], [-10, 42]);
      line(g, '#22303f', 10, [7, 18], [10, 42]);
      line(g, '#ffb52e', 9, [-10, -6], [-26, -20 - k * 14]);
      line(g, '#ffb52e', 9, [10, -6], [26, -20 - k * 14]);
      roundRect(g, -13, -12, 26, 34, 8, '#ffb52e');
      circle(g, -27, -24 - k * 14, 7, '#fff');
      circle(g, 27, -24 - k * 14, 7, '#fff');
      circle(g, 0, -23, 11, '#e8b48c');
      shape(g, '#4a2c17', [-11, -25], [-6, -36], [7, -36], [11, -25]);
    });
    if (s.phase === 'side' || s.phase === 'height') {
      const [x, y] = target(s.side, s.phase === 'side' ? 0 : s.height);
      line(g, '#ffe14a', 3, [x, ground + 20], [x, s.phase === 'side' ? ground - 8 : y + 14]);
      shape(g, '#ffe14a', [x, ground + 6], [x - 11, ground + 26], [x + 11, ground + 26]);
      if (s.phase === 'height') {
        circle(g, x, y, 13, '#ffe14a55');
        line(g, '#ffe14a', 3, [x - 13, y], [x + 13, y]);
        line(g, '#ffe14a', 3, [x, y - 13], [x, y + 13]);
      }
    }
    const [tx, ty] = target(s.side, s.height);
    const t = s.phase === 'fly' || s.phase === 'done' ? s.t : 0;
    const drop = s.phase === 'done' && s.result !== 'miss' ? Math.min(ground - 10 - ty, 260 * s.clock ** 2) : 0;
    const [bx, by, r] = [W / 2 + (tx - W / 2) * t, SPOT + (ty - SPOT) * t - Math.sin(t * Math.PI) * 30 + Math.max(0, drop), 19 - 9 * t];
    if (!t) oval(g, bx, by + 17, 17, 5, '#0003');
    at(g, bx, by, t * 9, r / 19, () => {
      circle(g, 0, 0, 19, '#fff');
      circle(g, 0, 0, 6, '#22262e');
      for (let i = 0; i < 5; i++) circle(g, Math.sin(i * 1.257) * 15, Math.cos(i * 1.257) * 15, 3.6, '#22262e');
    });
    if (s.phase === 'done') write(g, s.result === 'corner' ? '+2' : s.result === 'goal' ? '+1' : '✕', W / 2, 335, 62, s.result === 'goal' || s.result === 'corner' ? '#fff27a' : '#ffd0c8');
  },
});
export default game.default;
export { css };
