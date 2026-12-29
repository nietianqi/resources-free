import { action } from '../action/action.ts';
import { at, circle, fade, line, oval, ring, roundRect, write } from '../action/paint.ts';
import { GRAVITY, H, hoopAt, make, R, RIM, speed, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.lives,
  draw(g, s) {
    fade(g, W, H, '#f7d9a8', '#f0b57c');
    for (let i = 0; i < 9; i++) roundRect(g, i * 48 - 10, 0, 3, 470, 0, '#ffffff30');
    roundRect(g, 0, 470, W, 90, 0, '#b8703d');
    for (let i = 0; i < 5; i++) roundRect(g, 0, 470 + i * 19, W, 2, 0, '#94552a');
    const [hx, hy] = hoopAt(s);
    line(g, '#6b7787', 9, [hx, 470], [hx, hy - 20]);
    roundRect(g, hx - 52, hy - 84, 104, 72, 6, '#fff');
    roundRect(g, hx - 46, hy - 78, 92, 60, 4, '#e8f1f8');
    g.strokeStyle = '#e0533d';
    g.lineWidth = 4;
    g.strokeRect(hx - 20, hy - 58, 40, 30);
    const ball = () => at(g, s.x, s.y, s.x / 22, 1, () => {
      circle(g, 0, 0, R, '#ef7d29');
      line(g, '#7a3510', 2, [-R, 0], [R, 0]);
      line(g, '#7a3510', 2, [0, -R], [0, R]);
      ring(g, -R * 1.15, 0, R * 0.95, '#7a3510', 2, -0.9, 0.9);
      ring(g, R * 1.15, 0, R * 0.95, '#7a3510', 2, 2.24, 4.04);
    });
    oval(g, hx, hy, RIM, 7, '#a83a1c');
    oval(g, hx, hy, RIM - 5, 4, '#7a2a14');
    const under = s.fly && s.vy > 0 && s.y > hy - R && s.y < hy + 60;
    if (under) ball();
    const sway = s.scored && s.y < hy + 90 ? 8 : 0;
    for (let i = 0; i <= 6; i++) {
      line(g, '#fffdf4', 2, [hx - RIM + i * 10, hy + 3], [hx - 17 + ((i * 1.0) % 7) * 5.7, hy + 44 + sway]);
      if (i < 6) line(g, '#fffdf4', 2, [hx - RIM + i * 10, hy + 4], [hx - 24 + (i + 1) * 7.6, hy + 24]);
    }
    g.strokeStyle = '#e0533d';
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(hx, hy, RIM, 7, 0, 0, Math.PI);
    g.stroke();
    if (!s.fly) {
      const [vx, vy] = speed(s.aim);
      if (Math.hypot(...s.aim) > 20) for (let i = 1; i < 11; i++) {
        const t = i * 0.055;
        circle(g, s.x + vx * t, s.y + vy * t + (GRAVITY * t * t) / 2, 5 - i * 0.3, '#ffffffd0');
      }
      oval(g, s.x, s.y + 20, 18, 5, '#0003');
    }
    if (!under) ball();
    if (s.fly && s.scored) write(g, `+${s.last}`, hx, hy - 110, 40, '#c0321a');
  },
});
export default game.default;
export { css };
