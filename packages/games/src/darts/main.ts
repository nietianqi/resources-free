import { action } from '../action/action.ts';
import { at, circle, fade, line, ring, roundRect, shape, write } from '../action/paint.ts';
import { CX, CY, H, make, ORDER, R, RINGS, spread, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, low: true, goal: (s) => s.left,
  draw(g, s) {
    fade(g, W, H, '#6a3b22', '#4b2715');
    for (let i = 0; i < 9; i++) roundRect(g, 0, i * 60, W, 2, 0, '#00000030');
    circle(g, CX, CY + 5, R + 36, '#0005');
    circle(g, CX, CY, R + 32, '#17181c');
    const wedge = (i: number, from: number, to: number, color: string) => {
      const a = ((i - 0.5) * Math.PI) / 10 - Math.PI / 2;
      g.fillStyle = color;
      g.beginPath();
      g.arc(CX, CY, R * to, a, a + Math.PI / 10);
      g.arc(CX, CY, R * from, a + Math.PI / 10, a, true);
      g.fill();
    };
    ORDER.forEach((n, i) => {
      wedge(i, 0, 1, i % 2 ? '#f0e2c0' : '#1f2126');
      for (const [from, to] of [RINGS.triple, RINGS.double]) wedge(i, from, to, i % 2 ? '#1f8a4c' : '#d8382c');
      const a = (i * Math.PI) / 10;
      write(g, n, CX + Math.sin(a) * (R + 17), CY - Math.cos(a) * (R + 17), 18, '#f7f2e4');
    });
    circle(g, CX, CY, R * RINGS.outer, '#1f8a4c');
    circle(g, CX, CY, R * RINGS.bull, '#d8382c');
    const dart = (x: number, y: number, k: number) => at(g, x, y, 0.5, k, () => {
      line(g, '#c9d1da', 2.5, [0, 0], [0, 12]);
      line(g, '#33383f', 6, [0, 13], [0, 27]);
      shape(g, '#ffb52e', [0, 26], [-9, 34], [-9, 47], [0, 40], [9, 47], [9, 34]);
    });
    for (const hit of s.turn) dart(hit.x, hit.y, 1);
    if (s.fly > 0) dart(s.land[0], s.land[1] + (1 - s.fly) * 190, 2.4 - 1.4 * s.fly);
    if (!s.fly && s.wait <= 0 && !s.over) {
      ring(g, s.x, s.y, spread(s.clock), '#fff', 4);
      ring(g, s.x, s.y, spread(s.clock), spread(s.clock) < 9 ? '#22c55e' : '#2f7de0', 2.5);
      circle(g, s.x, s.y, 2.5, '#fff');
    }
    for (let i = 0; i < 3; i++) {
      roundRect(g, 62 + i * 96, 426, 84, 46, 10, '#0006');
      write(g, s.turn[i]?.name ?? '', 104 + i * 96, 450, 22, '#ffe59a');
    }
    if (s.bust) {
      roundRect(g, 120, 170, 160, 74, 14, '#000b');
      write(g, '✕', CX, 209, 50, '#ff8a7a');
    }
  },
});
export default game.default;
export { css };
