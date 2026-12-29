import { action } from '../action/action.ts';
import { at, circle, fade, fruit, line, ring, shape } from '../action/paint.ts';
import { CX, CY, H, make, R, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, level: (s) => s.stage, goal: (s) => s.left,
  draw(g, s, time) {
    fade(g, W, H, '#f6d9a6', '#e8a86a');
    for (let i = 0; i < 12; i++) at(g, CX, CY, i * 0.5236 + time * 0.03, 1, () => shape(g, '#ffffff22', [0, 0], [-60, 520], [60, 520]));
    // An arrow with its tip at the origin, pointing up.
    const arrow = () => {
      line(g, '#6b4423', 5, [0, 4], [0, 62]);
      shape(g, '#77808c', [0, -14], [-7, 8], [7, 8]);
      shape(g, '#2f7de0', [0, 44], [-10, 56], [-10, 74], [0, 64], [10, 74], [10, 56]);
    };
    const gone = s.wait > 0 ? (0.7 - s.wait) / 0.7 : 0;
    g.globalAlpha = 1 - gone;
    at(g, CX, CY, s.angle, 1 + gone * 0.5, () => {
      for (const a of s.arrows) at(g, Math.cos(a) * (R - 12), Math.sin(a) * (R - 12), a - Math.PI / 2, 1, arrow);
      circle(g, 0, 0, R, '#7a4a26');
      circle(g, 0, 0, R - 8, '#d9a466');
      for (const [r, c] of [[60, '#c48d50'], [44, '#c48d50'], [28, '#c48d50'], [12, '#b37b40']] as const) ring(g, 3, -2, r, c, 4);
      for (const a of s.apples) fruit(g, 5, Math.cos(a) * (R + 13), Math.sin(a) * (R + 13), 14, a + Math.PI / 2);
    });
    g.globalAlpha = 1;
    if (s.fail > 0) at(g, CX + (0.8 - s.fail) * 130, CY + R + 40 + (0.8 - s.fail) * 330, (0.8 - s.fail) * 9, 1, arrow);
    else if (s.left > 0) at(g, CX, 452 - (452 - CY - R) * s.fly, 0, 1, arrow);
    for (let i = 0; i < s.left; i++) at(g, 26, H - 24 - i * 19, 0.9, 0.36, arrow);
  },
});

export default game.default;
export { css };
