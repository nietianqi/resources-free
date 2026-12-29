import { action } from '../action/action.ts';
import { at, circle, fade, line, oval, ring, roundRect, shape, write } from '../action/paint.ts';
import { ARROWS, CX, CY, H, make, rangeOf, shake, sight, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const RINGS = ['#fff', '#fff', '#2b2f38', '#2b2f38', '#3f9be0', '#3f9be0', '#e5483c', '#e5483c', '#ffd43b', '#ffd43b'];
const game = action<State>({
  width: W, height: H, make, step, css, goal: (s) => `${Math.min(ARROWS, s.shot + 1)}/${ARROWS}`,
  draw(g, s, time) {
    const { r, metres } = rangeOf(Math.min(s.shot, ARROWS - 1));
    fade(g, W, H, '#a8dcf3', '#e6f6ee');
    for (let i = 0; i < 9; i++) oval(g, i * 55 - 10, 258, 44, 40 + (i % 3) * 10, i % 2 ? '#5f9a55' : '#6fab62');
    roundRect(g, 0, 262, W, 300, 0, '#8ccb6d');
    for (let i = 0; i < 6; i++) roundRect(g, 0, 270 + i * i * 9, W, 5 + i * 3, 0, '#ffffff12');
    line(g, '#8a5a30', 8, [CX, CY - r], [CX - r * 0.9, CY + r + 46]);
    line(g, '#8a5a30', 8, [CX, CY - r], [CX + r * 0.9, CY + r + 46]);
    circle(g, CX, CY, r + 7, '#d9b878');
    RINGS.forEach((c, i) => {
      circle(g, CX, CY, r * (1 - i / 10), c);
      ring(g, CX, CY, r * (1 - i / 10), i === 2 || i === 3 ? '#ffffff60' : '#00000040', 1);
    });
    for (const hit of s.hits) {
      line(g, '#4a3420', 3, [hit.x, hit.y], [hit.x + 5, hit.y + 13]);
      shape(g, '#e5483c', [hit.x + 2, hit.y + 9], [hit.x + 9, hit.y + 11], [hit.x + 10, hit.y + 20], [hit.x + 3, hit.y + 18]);
      circle(g, hit.x, hit.y, 3, '#1c1c1c');
    }
    // Wind flag.
    line(g, '#6b4a2b', 5, [44, 120], [44, 30]);
    const blow = s.wind * 44;
    shape(g, '#e5483c', [44, 32], [44 + blow, 38 + Math.sin(time * 7) * 4], [44, 56]);
    write(g, `${s.wind > 0 ? '→' : '←'} ${Math.abs(s.wind * (rangeOf(Math.min(s.shot, 9)).wind ? 5 : 0)).toFixed(1)}`, 44, 136, 17, '#23402a');
    write(g, `${metres} m`, W - 50, 40, 22, '#23402a');
    if (s.fly > 0) {
      const [x, y] = [CX + (s.land[0] - CX) * s.fly, 430 + (s.land[1] - 430) * s.fly - Math.sin(s.fly * 3.14) * 26];
      at(g, x, y, 0, 1.6 - 1.2 * s.fly, () => {
        line(g, '#4a3420', 5, [0, 0], [0, 46]);
        shape(g, '#8d99a6', [0, -12], [-6, 3], [6, 3]);
        shape(g, '#e5483c', [0, 34], [-10, 50], [0, 45], [10, 50]);
      });
    } else if (s.wait <= 0 && !s.over) {
      const [x, y] = sight(s);
      ring(g, x, y, 13 + shake(s.draw) * 0.5, s.draw > 1 && s.draw < 2.2 ? '#17a34a' : '#1f2937', 3);
      circle(g, x, y, 3, '#1f2937');
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(g, '#1f2937', 2, [x + a * 11, y + b * 11], [x + a * 22, y + b * 22]);
    }
    const pull = Math.min(1, s.draw / 1.1) * (s.fly || s.wait > 0 ? 0 : 1);
    g.strokeStyle = '#8a4b22';
    g.lineWidth = 11;
    g.beginPath();
    g.arc(CX, 560 + pull * 8, 130, Math.PI * 1.13, Math.PI * 1.87);
    g.stroke();
    line(g, '#f4ead8', 2, [CX - 120, 508 + pull * 8], [CX, 508 + pull * 22], [CX + 120, 508 + pull * 8]);
    if (!s.fly && s.wait <= 0) {
      line(g, '#4a3420', 5, [CX, 508 + pull * 22], [CX, 412 + pull * 22]);
      shape(g, '#8d99a6', [CX, 396 + pull * 22], [CX - 7, 414 + pull * 22], [CX + 7, 414 + pull * 22]);
    }
    const last = s.hits.at(-1);
    if (s.wait > 0 && last) write(g, last.points, CX, 350, 54, last.points > 8 ? '#b45309' : '#23402a');
  },
});
export default game.default;
export { css };
