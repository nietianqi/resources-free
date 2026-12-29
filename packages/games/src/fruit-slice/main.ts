import { action } from '../action/action.ts';
import { at, circle, fade, fruit, line, oval, roundRect, write } from '../action/paint.ts';
import { BOMB, H, make, R, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const FLESH = ['#ff8fa8', '#ff9a86', '#d3adf5', '#ffd08a', '#ffc4b5', '#fff0d9', '#fff7bf', '#ffe3e8', '#fff0a8', '#ecf7c9', '#ff5d6c'];
const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.lives,
  draw(g, s, time) {
    fade(g, W, H, '#a8693c', '#7a4522');
    for (let i = 0; i < 6; i++) {
      roundRect(g, i * 72, 0, 3, H, 0, '#5f3417');
      for (let k = 0; k < 4; k++) line(g, '#8a5029', 2, [i * 72 + 16 + k * 14, (k * 170 + i * 60) % H], [i * 72 + 18 + k * 13, ((k * 170 + i * 60) % H) + 90]);
    }
    for (const d of s.drops) circle(g, d.x, d.y, 5 - d.age * 6, FLESH[d.kind % 11]);
    for (const f of s.list) {
      if (f.kind === BOMB) at(g, f.x, f.y, f.turn, 1, () => {
        line(g, '#c9a15c', 5, [0, -R + 3], [7, -R - 9]);
        circle(g, 8, -R - 11, 5 + Math.sin(time * 40) * 2, '#ffd23f');
        circle(g, 0, 0, R - 2, '#23262e');
        line(g, '#e5483c', 6, [-9, -9], [9, 9]);
        line(g, '#e5483c', 6, [9, -9], [-9, 9]);
      });
      else if (!f.cut) fruit(g, f.kind, f.x, f.y, R, f.turn);
      else for (const side of [-1, 1]) at(g, f.x - Math.sin(f.way) * side * f.cut * 110, f.y + Math.cos(f.way) * side * f.cut * 110, f.way + side * f.cut * 2, 1, () => {
        g.save();
        g.beginPath();
        g.rect(-60, side < 0 ? -60 : 0, 120, 60);
        g.clip();
        fruit(g, f.kind, 0, 0, R, 0);
        g.restore();
        oval(g, 0, 0, R - 1, 7, FLESH[f.kind % 11]);
      });
    }
    if (s.blade.length > 1) {
      const b = s.blade;
      for (let i = 1; i < b.length; i++) line(g, '#ffffffd0', 2 + (6 * i) / b.length, [b[i - 1].x, b[i - 1].y], [b[i].x, b[i].y]);
    }
    for (const p of s.pops) if (p.age >= 0) write(g, p.text, p.x, p.y - p.age * 46, p.text.endsWith('!') ? 38 : 24, p.text === '✕' ? '#ff6b5e' : '#fff3b0');
    if (s.boom > 0) {
      circle(g, s.blade.at(-1)?.x ?? W / 2, s.blade.at(-1)?.y ?? H / 2, (0.9 - s.boom) * 800, `rgba(255,244,214,${0.4 + s.boom * 0.6})`);
    }
  },
});

export default game.default;
export { css };
