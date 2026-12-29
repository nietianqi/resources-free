import { action } from '../action/action.ts';
import { at, circle, line, ring, roundRect, shape, write } from '../action/paint.ts';
import { ENDS, H, HOG, HOUSE, HX, HY, make, R, START, step, STONES, turnOf, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, levels: true, streak: true, goal: (s) => `${s.points[0]}:${s.points[1]}`, level: (s) => `${s.end}/${Math.max(ENDS, s.end)}`, detail: (s) => s.points.join(' : '),
  draw(g, s, time) {
    roundRect(g, 0, 0, W, H, 0, '#2f6d92');
    roundRect(g, 14, 0, W - 28, H, 0, '#e8f4fb');
    for (let i = 0; i < 30; i++) circle(g, 24 + ((i * 73) % 272), (i * 137) % H, 1.4, '#c7dfee');
    line(g, '#9fbfd4', 2, [HX, 0], [HX, H]);
    line(g, '#9fbfd4', 2, [14, HY], [W - 14, HY]);
    line(g, '#d64545', 5, [14, HOG], [W - 14, HOG]);
    for (const [k, c] of [[1, '#3f8fd0'], [0.68, '#f7fbfe'], [0.4, '#e0574f'], [0.14, '#f7fbfe']] as const) circle(g, HX, HY, HOUSE * k, c);
    ring(g, HX, HY, HOUSE, '#22577d', 2);
    line(g, '#ffffff90', 1.5, [HX - HOUSE, HY], [HX + HOUSE, HY]);
    const stone = (x: number, y: number, side: number, k = 1) => at(g, x, y, 0, k, () => {
      circle(g, 1.5, 3, R, '#0003');
      circle(g, 0, 0, R, '#6b7683');
      circle(g, 0, 0, R - 3, side ? '#f2c230' : '#d6322b');
      line(g, '#fff', 3.4, [-4, 0], [4, 0]);
    });
    if (s.mode === 'aim') {
      const side = turnOf(s);
      if (!side) {
        // The arrow shows direction and strength, not where the stone ends up.
        const far = 40 + s.power * 190;
        const [c, d] = [Math.sin(s.aim), -Math.cos(s.aim)];
        if (s.power) {
          line(g, '#1f4e6d', 4, [HX, START - 18], [HX + c * far, START + d * far]);
          at(g, HX + c * far, START + d * far, s.aim, 1, () => shape(g, '#1f4e6d', [0, -14], [-8, 3], [8, 3]));
        }
        roundRect(g, W - 40, 430, 12, 170, 6, '#1f4e6d30');
        roundRect(g, W - 40, 600 - 170 * s.power, 12, 170 * s.power, 6, '#e0574f');
        write(g, `${Math.round(s.power * 100)}`, W - 34, 416, 15, '#1f4e6d');
      }
      stone(HX, START, side);
      write(g, s.curl > 0 ? '↻' : '↺', HX + 34, START + 1, 30, '#1f4e6d');
    }
    for (const a of s.stones) stone(a.x, a.y, a.side);
    if (s.brush) {
      const a = s.stones.at(-1);
      if (a) at(g, a.x + Math.sin(time * 40) * 9, a.y - 24, 0.4, 1, () => {
        line(g, '#8a5a30', 4, [0, 0], [16, 34]);
        roundRect(g, -10, -5, 20, 8, 3, '#22262e');
      });
    }
    if (s.mode === 'run' && turnOf(s) === 0) {
      roundRect(g, 24, 612, 100, 12, 6, '#1f4e6d30');
      roundRect(g, 24, 612, 100 * s.energy, 12, 6, '#3aa655');
    }
    for (const side of [0, 1]) {
      const left = STONES - Math.floor((s.shot + (side === s.first ? 1 : 0)) / 2) - (s.mode === 'run' && turnOf(s) === side ? 1 : 0);
      for (let i = 0; i < left; i++) stone(side ? W - 28 : 28, 372 + i * 21, side, 0.62);
    }
    if (s.mode === 'count') write(g, s.gain[0] ? `+${s.gain[0]}` : s.gain[1] ? `−${s.gain[1]}` : '0', HX, 260, 66, s.gain[0] ? '#1d7a3a' : '#c8372e');
  },
});

export default game.default;
export { css };
