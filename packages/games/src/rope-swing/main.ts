import { action } from '../action/action.ts';
import { circle, fade, line, oval, ring, roundRect, shape } from '../action/paint.ts';
import { H, make, nearest, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const star = (x: number, y: number, r: number): [number, number][] => Array.from({ length: 10 }, (_, i) => [x + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r), y - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)]);
const game = action<State>({
  width: W, height: H, make, step, css,
  draw(g, s, time) {
    const cam = s.x - 110;
    fade(g, W, H, '#2b2f6b', '#8e5a9a', '#ffb27a');
    circle(g, 290 - (cam * 0.02) % 60, 300, 46, '#ffe3a1');
    for (const [far, color, top] of [[0.2, '#6a4a86', 330], [0.45, '#4c3a70', 380]] as const) for (let i = 0; i < 8; i++) {
      const x = ((i * 90 - cam * far) % 720 + 720) % 720 - 120;
      const tall = 60 + ((i * 47) % 90);
      roundRect(g, x, top + 60 - tall, 74, 400, 4, color);
      for (let k = 0; k < 4; k++) roundRect(g, x + 12 + (k % 2) * 30, top + 76 - tall + (k >> 1) * 26, 12, 13, 2, '#ffd98a55');
    }
    for (let i = 0; i < 20; i++) {
      const x = ((i * 22 - cam) % 440 + 440) % 440 - 30;
      shape(g, '#241b3a', [x, H], [x + 11, H - 30], [x + 22, H]);
    }
    const next = s.rope ? null : nearest(s);
    for (const p of s.hooks) {
      line(g, '#1f1a35', 5, [p.x - cam, 0], [p.x - cam, p.y]);
      circle(g, p.x - cam, p.y, 9, p === next || p === s.rope?.hook ? '#ffd23f' : '#cfd6ea');
      circle(g, p.x - cam, p.y, 4, '#1f1a35');
      if (p === next) ring(g, p.x - cam, p.y, 14 + Math.sin(time * 8) * 2, '#ffd23f', 2);
    }
    for (const p of s.stars) if (!p.got) shape(g, '#ffd23f', ...star(p.x - cam, p.y, 13));
    const [x, y] = [s.x - cam, s.y];
    if (s.rope) line(g, '#f6ead0', 3, [x + 4, y - 14], [s.rope.hook.x - cam, s.rope.hook.y]);
    const lean = Math.max(-10, Math.min(10, s.vx / 30));
    line(g, '#7a4a24', 6, [x - 2, y + 10], [x - 6 - lean, y + 25]);
    line(g, '#7a4a24', 6, [x + 3, y + 10], [x + 4 - lean, y + 26]);
    line(g, '#7a4a24', 4, [x - 7, y + 8], [x - 18 - lean, y + 4], [x - 21 - lean, y - 8]);
    oval(g, x, y + 4, 10, 13, '#8f5a2e');
    line(g, '#7a4a24', 5, [x + 2, y], [x + 5, y - 15]);
    circle(g, x + 1, y - 11, 10, '#8f5a2e');
    oval(g, x + 4, y - 9, 6.5, 6, '#f0c89a');
    circle(g, x + 3, y - 12, 1.7, '#22150d');
    circle(g, x + 7.5, y - 12, 1.7, '#22150d');
  },
});
export default game.default;
export { css };
