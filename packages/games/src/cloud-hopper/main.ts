import { action } from '../action/action.ts';
import { at, circle, fade, line, oval, shape } from '../action/paint.ts';
import { crowX, H, make, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const star = (x: number, y: number, r: number): [number, number][] => Array.from({ length: 10 }, (_, i) => [x + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r), y - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)]);
const game = action<State>({
  width: W, height: H, make, step, css,
  draw(g, s, time) {
    const k = Math.min(1, s.top / 14000);
    const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`;
    fade(g, W, H, mix([95, 176, 232], [22, 22, 64]), mix([214, 240, 250], [92, 72, 140]));
    if (k > 0.3) for (let i = 0; i < 40; i++) circle(g, (i * 83) % W, (((i * 131 + s.top * 0.06) % H) + H) % H, 1.2, `rgba(255,255,255,${k * 0.8})`);
    for (let i = 0; i < 6; i++) oval(g, (i * 71) % W, (i * 118 + s.top * 0.2) % (H + 80) - 40, 46, 13, '#ffffff28');
    const y = (v: number) => H - (v - s.top);
    for (const p of s.steps) {
      if (p.gone > 0.5) continue;
      g.globalAlpha = p.gone ? 1 - p.gone * 2 : 1;
      const [a, b] = p.kind === 'still' ? ['#ffffff', '#d5e6f3'] : p.kind === 'move' ? ['#ffe08a', '#efb84c'] : ['#c4cbd6', '#98a2b3'];
      const top = y(p.y) + p.gone * 90;
      if (p.w > 200) shape(g, '#7cc46d', [0, top], [W, top], [W, H + 20], [0, H + 20]);
      else {
        oval(g, p.x, top + 8, p.w / 2, 9, b);
        for (const [dx, r] of [[-0.28, 11], [0.02, 14], [0.3, 10]]) oval(g, p.x + dx * p.w, top + 5, r + 5, r * 0.75, a);
        oval(g, p.x, top + 6, p.w / 2 - 3, 6, a);
        if (p.kind === 'weak') line(g, '#667085', 2, [p.x - 9, top], [p.x - 2, top + 7], [p.x + 3, top + 1], [p.x + 9, top + 9]);
      }
      if (p.spring) {
        line(g, '#667085', 3, [p.x - 8, top], [p.x + 8, top - 4], [p.x - 8, top - 8], [p.x + 8, top - 12]);
        line(g, '#e5483c', 5, [p.x - 11, top - 14], [p.x + 11, top - 14]);
      }
      g.globalAlpha = 1;
    }
    for (const p of s.stars) if (!p.got) shape(g, '#ffc52e', ...star(p.x, y(p.y), 12));
    for (const c of s.crows) at(g, crowX(s, c), y(c.y), 0, 1, () => {
      const flap = Math.sin(time * 9 + c.from) * 12;
      shape(g, '#2b2d42', [-4, -2], [-26, -8 - flap], [-14, 5]);
      shape(g, '#2b2d42', [4, -2], [26, -8 - flap], [14, 5]);
      oval(g, 0, 0, 13, 10, '#3d405b');
      shape(g, '#ffb52e', [-4, 3], [4, 3], [0, 11]);
      circle(g, -4, -3, 2.6, '#fff');
      circle(g, 4, -3, 2.6, '#fff');
    });
    const up = s.vy > 0;
    at(g, s.x, y(s.y), Math.max(-0.25, Math.min(0.25, s.vx / 1200)), 1, () => {
      oval(g, -7, -22, 4.5, up ? 13 : 10, '#f6f1ea', -0.18);
      oval(g, 7, -22, 4.5, up ? 13 : 10, '#f6f1ea', 0.18);
      oval(g, -7, -21, 2, 8, '#f4a7b5', -0.18);
      oval(g, 7, -21, 2, 8, '#f4a7b5', 0.18);
      oval(g, 0, 0, 14, up ? 17 : 15, '#f6f1ea');
      oval(g, -7, 16, 6, up ? 6 : 3.5, '#e8dfd2');
      oval(g, 7, 16, 6, up ? 6 : 3.5, '#e8dfd2');
      circle(g, -5, -5, 2, '#22262e');
      circle(g, 5, -5, 2, '#22262e');
      oval(g, 0, 0, 2.4, 1.7, '#ee7f95');
    });
  },
});

export default game.default;
export { css };
