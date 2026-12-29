import { action } from '../action/action.ts';
import { at, circle, fade, line, roundRect, shape } from '../action/paint.ts';
import { H, make, RADIUS, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.lives, level: (s) => s.wave,
  draw(g, s, time) {
    fade(g, W, H, '#0c1030', '#1c1642');
    for (let i = 0; i < 70; i++) roundRect(g, (i * 137) % W, (i * 211) % H, 1 + (i % 3) * 0.7, 1 + (i % 3) * 0.7, 1, `rgba(210,220,255,${0.3 + (i % 5) * 0.13})`);
    // Whatever touches an edge is drawn on the other side as well.
    const around = (x: number, y: number, r: number, body: (x: number, y: number) => void) => {
      for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) if (x + dx > -r && x + dx < W + r && y + dy > -r && y + dy < H + r) body(x + dx, y + dy);
    };
    for (const r of s.rocks) around(r.x, r.y, RADIUS[r.size] + 6, (x, y) => at(g, x, y, r.look + time * r.spin, RADIUS[r.size] / 40, () => {
      shape(g, '#a08a78', ...Array.from({ length: 10 }, (_, i): [number, number] => {
        const k = 40 * (0.86 + 0.18 * Math.sin(i * 2.3 + r.look * 5));
        return [Math.cos((i * Math.PI) / 5) * k, Math.sin((i * Math.PI) / 5) * k];
      }));
      circle(g, -10, -10, 10, '#7f6b5d');
      circle(g, 14, 6, 7, '#7f6b5d');
      circle(g, -4, 17, 5, '#8b7566');
    }));
    for (const shot of s.shots) circle(g, shot.x, shot.y, 3, '#8ff3ff');
    for (const b of s.booms) {
      g.globalAlpha = 1 - b.age / 0.4;
      circle(g, b.x, b.y, b.r * (0.5 + b.age * 2.4), '#ffb84a');
      circle(g, b.x, b.y, b.r * (0.3 + b.age * 1.2), '#fff3cf');
      g.globalAlpha = 1;
    }
    if (s.lives > 0 && (!s.safe || Math.floor(time * 10) % 2)) around(s.x, s.y, 26, (x, y) => at(g, x, y, s.a, 1, () => {
      if (s.push) shape(g, '#ff8a3c', [-9, -5], [-20 - Math.sin(time * 50) * 5, 0], [-9, 5]);
      shape(g, '#eef3ff', [18, 0], [-11, -11], [-6, 0], [-11, 11]);
      line(g, '#4aa3ff', 3, [8, 0], [-4, 0]);
    }));
  },
});
export default game.default;
export { css };
