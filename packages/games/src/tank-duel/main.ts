import { action } from '../action/action.ts';
import { at, circle, fade, line, oval, roundRect, shape, write } from '../action/paint.ts';
import { H, HIGH, LOW, make, step, top, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, levels: true, streak: true,
  draw(g, s) {
    fade(g, W, H, '#f7b26a', '#fbe3b3');
    circle(g, 500, 110, 38, '#fff2c4');
    shape(g, '#e39a5c', [0, 330], [90, 220], [190, 300], [310, 200], [430, 300], [540, 230], [W, 310], [W, H], [0, H]);
    shape(g, '#6f8f3f', [0, H], ...s.ground.map((y, i): [number, number] => [i * 4, y]), [W, H]);
    line(g, '#a9cf62', 6, ...s.ground.map((y, i): [number, number] => [i * 4, y + 2]));
    shape(g, '#7a5a34', [0, H], ...s.ground.map((y, i): [number, number] => [i * 4, y + 26]), [W, H]);
    for (const [x, y] of s.last) circle(g, x, y, 1.8, '#ffffffa0');
    s.tanks.forEach((t, i) => {
      const y = top(s, t.x);
      const [a, b] = i ? ['#c8452f', '#8f2c1b'] : ['#2f6fd6', '#1d468c'];
      at(g, t.x, y, 0, 1, () => {
        if (!t.life) circle(g, 0, -10, 20, '#0004');
        line(g, b, 8, [Math.cos(t.angle) * 7, -17 - Math.sin(t.angle) * 7], [Math.cos(t.angle) * 26, -17 - Math.sin(t.angle) * 26]);
        oval(g, 0, -15, 12, 9, t.life ? a : '#4b4b4b');
        roundRect(g, -19, -13, 38, 10, 4, t.life ? a : '#4b4b4b');
        roundRect(g, -21, -6, 42, 9, 4, '#2b2f38');
        for (let k = -2; k < 3; k++) circle(g, k * 8, -1.5, 2.6, '#8d99a6');
      });
      for (let k = 0; k < 3; k++) roundRect(g, t.x - 20 + k * 14, y - 56, 12, 6, 3, k < t.life ? '#3aa655' : '#00000030');
    });
    if (!s.turn && !s.ball && s.wait <= 0 && !s.over) {
      const me = s.tanks[0];
      const y = top(s, me.x) - 17;
      const far = 40 + ((s.power - LOW) / (HIGH - LOW)) * 95;
      const [c, d] = [Math.cos(me.angle), -Math.sin(me.angle)];
      line(g, '#ffffff', 4, [me.x + c * 34, y + d * 34], [me.x + c * far, y + d * far]);
      at(g, me.x + c * far, y + d * far, Math.atan2(d, c), 1, () => shape(g, '#fff', [12, 0], [-3, -8], [-3, 8]));
      write(g, `${Math.round((me.angle * 180) / Math.PI)}°  ${Math.round(((s.power - LOW) / (HIGH - LOW)) * 100)}%`, 20, 30, 20, '#5a3512', 'left');
    }
    write(g, `${s.wind < 0 ? '←' : s.wind ? '→' : ''} ${Math.abs(s.wind)}`, W / 2, 30, 24, '#5a3512');
    for (const [x, y] of s.trail.slice(-26)) circle(g, x, y, 2, '#ffffff90');
    if (s.ball) circle(g, s.ball.x, s.ball.y, 5.5, '#22262e');
    if (s.boom) {
      circle(g, s.boom.x, s.boom.y, 18 + s.boom.age * 60, `rgba(255,138,46,${1 - s.boom.age * 2})`);
      circle(g, s.boom.x, s.boom.y, 10 + s.boom.age * 34, `rgba(255,240,160,${1 - s.boom.age * 2})`);
    }
  },
});

export default game.default;
export { css };
