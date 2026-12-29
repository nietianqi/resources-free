import { action } from '../action/action.ts';
import { circle, fade, fruit, line, ring, roundRect, shape, write } from '../action/paint.ts';
import { BOX, H, LINE, make, SIZE, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, goal: (s) => `${s.big + 1}/${SIZE.length}`,
  draw(g, s, time) {
    fade(g, W, H, '#ffe9d6', '#ffd3dc');
    roundRect(g, 5, LINE, W - 10, H - LINE - 5, 12, '#c98a5b');
    roundRect(g, BOX.left, LINE - 6, BOX.right - BOX.left, BOX.floor - LINE + 6, 4, '#fff8ec');
    const danger = s.balls.some((b) => b.high > 0.2);
    g.setLineDash([9, 8]);
    line(g, danger && Math.floor(time * 8) % 2 ? '#e5483c' : '#e9a9a0', 3, [BOX.left, LINE], [BOX.right, LINE]);
    g.setLineDash([]);
    const face = (kind: number, x: number, y: number, turn: number) => {
      const r = SIZE[kind];
      fruit(g, kind, x, y, r, turn);
      if (r < 17) return;
      const [c, d] = [Math.cos(turn), Math.sin(turn)];
      for (const k of [-1, 1]) circle(g, x + c * k * r * 0.28 - d * r * 0.1, y + d * k * r * 0.28 + c * r * 0.1, r * 0.075, '#2b1a22');
      line(g, '#2b1a22', Math.max(1.5, r * 0.05), ...[-0.13, 0, 0.13].map((k): [number, number] => [x + c * k * r - d * r * (0.27 + (k ? 0 : 0.07)), y + d * k * r + c * r * (0.27 + (k ? 0 : 0.07))]));
    };
    for (const b of s.balls) face(b.kind, b.x, b.y, b.turn);
    for (const p of s.pops) ring(g, p.x, p.y, p.r * (1 + p.age * 3), `rgba(255,170,60,${1 - p.age / 0.35})`, 5);
    if (!s.end) {
      g.setLineDash([4, 9]);
      line(g, '#00000030', 2, [s.x, 90], [s.x, BOX.floor]);
      g.setLineDash([]);
      g.globalAlpha = s.wait ? 0.45 : 1;
      face(s.now, s.x, 72, 0);
      g.globalAlpha = 1;
    }
    roundRect(g, W - 62, 8, 54, 54, 12, '#ffffffb0');
    fruit(g, s.next, W - 35, 38, Math.min(17, SIZE[s.next] * 0.7));
    shape(g, '#b7798a', [W - 76, 28], [W - 66, 35], [W - 76, 42]);
    if (s.end) write(g, '✕', W / 2, 300, 120, '#e5483c');
  },
});

export default game.default;
export { css };
