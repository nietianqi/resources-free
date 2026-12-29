import { action } from '../action/action.ts';
import { at, circle, fade, line, oval, ring, roundRect, shape, write } from '../action/paint.ts';
import { H, hook, HX, HY, make, step, THINGS, W, type State, type Thing } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, goal: (s) => s.goal, level: (s) => s.stage,
  draw(g, s) {
    fade(g, W, 132, '#8fd0ee', '#e2f3e6');
    roundRect(g, 0, 128, W, H, 0, '#8a5a34');
    for (const [y, c] of [[128, '#6fae4e'], [142, '#a06a3c'], [240, '#8a5a34'], [360, '#734a2a'], [470, '#5f3c22']] as const) roundRect(g, 0, y, W, y === 128 ? 14 : 140, 0, c);
    for (let i = 0; i < 46; i++) oval(g, (i * 97) % W, 158 + ((i * 61) % 390), 4 + (i % 4), 2.5, '#00000022');
    const thing = (t: Thing, x = t.x, y = t.y) => at(g, x, y, (t.x * 7) % 1 - 0.5, THINGS[t.kind].r / 20, () => {
      if (t.kind === 'gem') {
        shape(g, '#58d6ff', [-20, -6], [-11, -18], [11, -18], [20, -6], [0, 20]);
        shape(g, '#d5f6ff', [-20, -6], [-11, -18], [0, -6]);
        shape(g, '#9be8ff', [-6, -6], [6, -6], [0, 20]);
      } else if (t.kind === 'bag') {
        oval(g, 0, 5, 18, 15, '#c98f4e');
        shape(g, '#c98f4e', [-8, -6], [-12, -19], [12, -19], [8, -6]);
        line(g, '#7a4a22', 4, [-9, -8], [9, -8]);
        write(g, '?', 0, 7, 19, '#5a3315');
      } else {
        const [a, b] = t.kind === 'stone' || t.kind === 'rock' ? ['#8d939e', '#b9bfc9'] : ['#f2b51d', '#ffe48a'];
        shape(g, a, [-19, 3], [-14, -12], [0, -19], [14, -14], [20, 1], [13, 15], [-4, 19], [-15, 14]);
        shape(g, b, [-13, -3], [-8, -11], [2, -14], [4, -7], [-5, -2]);
      }
    });
    for (const t of s.things) thing(t);
    const [x, y] = hook(s);
    line(g, '#3a2a1a', 2.5, [HX, HY - 8], [x, y]);
    if (s.got) thing(s.got, x + Math.sin(s.angle) * THINGS[s.got.kind].r * 0.8, y + Math.cos(s.angle) * THINGS[s.got.kind].r * 0.8);
    at(g, x, y, -s.angle, 1, () => {
      const open = s.got ? 5 : 10;
      for (const k of [-1, 1]) line(g, '#5b6470', 4, [0, -4], [k * open, 4], [k * (open - 3), 13]);
      circle(g, 0, -4, 5, '#7d8794');
    });
    // The digger with the winch.
    roundRect(g, HX - 58, 112, 116, 14, 5, '#7a4a22');
    ring(g, HX, HY - 8, 11, '#5b6470', 5);
    roundRect(g, HX - 48, 78, 24, 34, 8, '#c8452f');
    circle(g, HX - 36, 66, 13, '#f0c39b');
    shape(g, '#e9e2d6', [HX - 48, 69], [HX - 24, 69], [HX - 30, 88], [HX - 42, 88]);
    oval(g, HX - 36, 57, 17, 4.5, '#5a3a1c');
    roundRect(g, HX - 46, 44, 20, 13, 5, '#5a3a1c');
    line(g, '#c8452f', 7, [HX - 30, 88], [HX - 10, 97]);
    roundRect(g, 14, 14, 130, 16, 8, '#0003');
    roundRect(g, 14, 14, (130 * s.time) / 60, 16, 8, s.time < 10 ? '#e5483c' : '#3aa655');
    write(g, Math.ceil(s.time), 79, 23, 13);
    if (s.pop) write(g, s.pop.text, HX + 90, 70 - s.pop.age * 30, 28, '#8a5a00');
    if (s.wait > 0) write(g, '★', W / 2, 310, 130, '#ffd23f');
  },
});

export default game.default;
export { css };
