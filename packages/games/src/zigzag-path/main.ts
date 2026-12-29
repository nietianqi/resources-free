import { action } from '../action/action.ts';
import { circle, fade, oval, shape, write } from '../action/paint.ts';
import { H, make, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const [A, B, DEEP] = [33, 19, 60];
const game = action<State>({
  width: W, height: H, make, step, css,
  draw(g, s, time) {
    const hue = (s.steps * 0.9) % 360;
    fade(g, W, H, `hsl(${(265 + hue) % 360} 60% 86%)`, `hsl(${(225 + hue) % 360} 62% 74%)`);
    const at = (u: number, v: number): [number, number] => [W / 2 + (u - v - (s.cu - s.cv) * 0.6) * A, 390 - (u + v - s.cu - s.cv) * B];
    // Far tiles first.
    for (const t of [...s.tiles].sort((a, b) => b.u + b.v - a.u - a.v)) {
      const [x, y0] = at(t.u, t.v);
      const y = y0 + t.gone ** 2 * 900;
      if (y < -80 || y > H + 60) continue;
      shape(g, `hsl(${(258 + hue) % 360} 45% 45%)`, [x - A, y], [x, y + B], [x, y + B + DEEP], [x - A, y + DEEP]);
      shape(g, `hsl(${(258 + hue) % 360} 45% 36%)`, [x + A, y], [x, y + B], [x, y + B + DEEP], [x + A, y + DEEP]);
      shape(g, `hsl(${(258 + hue) % 360} 70% 68%)`, [x, y - B], [x + A, y], [x, y + B], [x - A, y]);
      if (t.gem) {
        const h = y - 15 + Math.sin(time * 4 + t.u) * 2;
        shape(g, '#ff4f8b', [x, h - 11], [x + 9, h], [x, h + 11], [x - 9, h]);
        shape(g, '#ffb0cb', [x, h - 11], [x + 3, h - 1], [x - 9, h]);
      }
    }
    const [x, y] = at(s.u, s.v);
    const drop = s.fall ** 2 * 900;
    if (!s.fall) oval(g, x, y + 2, 11, 6, '#0004');
    if (drop < 500) {
      circle(g, x, y - 10 + drop, 11, '#22263a');
      circle(g, x - 3.5, y - 14 + drop, 3.5, '#aab4dd');
    }
    write(g, s.score, W / 2, 66, 58, '#ffffffc0');
  },
});

export default game.default;
export { css };
