import { action } from '../action/action.ts';
import { circle, fade, ring, roundRect, write } from '../action/paint.ts';
import { BALL, EDGE, GOAL, H, make, PAD, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, levels: true, streak: true, goal: () => GOAL, detail: (s) => s.goals.join(' : '),
  draw(g, s) {
    fade(g, W, H, '#0f5c63', '#0b4650');
    for (let x = 6; x < W; x += 24) roundRect(g, x, H / 2 - 2, 12, 4, 2, '#ffffff50');
    ring(g, W / 2, H / 2, 52, '#ffffff30', 4);
    write(g, s.goals[1], W / 2, H / 2 - 84, 60, '#ffffff38');
    write(g, s.goals[0], W / 2, H / 2 + 88, 60, '#ffffff38');
    s.trail.forEach(([x, y], i) => circle(g, x, y, BALL * (i / 18), `rgba(255,226,122,${i / 40})`));
    roundRect(g, s.foe - PAD / 2, EDGE - 6, PAD, 13, 6, '#ff7a59');
    roundRect(g, s.foe - PAD / 2 + 6, EDGE - 4, PAD - 12, 3, 2, '#ffc3b0');
    roundRect(g, s.me - PAD / 2, H - EDGE - 6, PAD, 13, 6, '#54c7ff');
    roundRect(g, s.me - PAD / 2 + 6, H - EDGE - 4, PAD - 12, 3, 2, '#c8eeff');
    circle(g, s.x, s.y, BALL, '#fff');
    if (s.wait > 0) ring(g, s.x, s.y, 14 + s.wait * 22, '#ffe27a', 3);
  },
});
export default game.default;
export { css };
