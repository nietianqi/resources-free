import { action } from '../action/action.ts';
import { circle, fade, line, ring, roundRect, shape, write } from '../action/paint.ts';
import { BUMPERS, FLIP, H, LANES, make, R, step, TARGETS, tip, W, WALLS, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.balls, level: (s) => `×${s.times}`,
  draw(g, s) {
    fade(g, W, H, '#1b1040', '#3a1a5e', '#241046');
    for (let i = 0; i < 12; i++) ring(g, 180, 245, 60 + i * 26, `rgba(140,110,255,${0.1 - i * 0.006})`, 3);
    shape(g, '#2ec4b6', [44, 350], [44, 424], [92, 456]);
    shape(g, '#2ec4b6', [316, 350], [316, 424], [268, 456]);
    shape(g, '#130a2c', [0, 448], [96, 512], [96, H], [0, H]);
    shape(g, '#130a2c', [W, 448], [264, 512], [264, H], [W, H]);
    for (const [a, b, soft] of WALLS) line(g, soft > 0.9 ? '#ffd23f' : '#c9b8ff', 6, a, b);
    LANES.forEach((x, i) => circle(g, x, 74, 8, s.lanes[i] ? '#ffe45c' : '#5b4a94'));
    TARGETS.forEach(([x, y], i) => roundRect(g, x - 4, y - 12, 8, 24, 3, s.lit[i] ? '#5b4a94' : '#ff5d8f'));
    BUMPERS.forEach(([x, y, r], i) => {
      circle(g, x, y, r + (s.flash[i] ? 5 : 0), s.flash[i] ? '#fff2a8' : '#ff8c42');
      circle(g, x, y, r - 6, '#fff');
      circle(g, x, y, r - 10, '#e63946');
      write(g, 100, x, y + 1, 13);
    });
    for (const side of [0, 1] as const) {
      const pivot: [number, number] = [side ? FLIP.right : FLIP.left, FLIP.y];
      line(g, '#ff5d8f', 15, pivot, tip(side, s.flips[side]));
      line(g, '#ffc2d6', 4, pivot, tip(side, s.flips[side]));
      circle(g, ...pivot, 4, '#5a1030');
    }
    circle(g, s.x, s.y, R, '#d9e0ea');
    circle(g, s.x - 2.5, s.y - 3, 3, '#fff');
    write(g, `×${s.times}`, 180, 330, 34, '#ffffff45');
  },
});

export default game.default;
export { css };
