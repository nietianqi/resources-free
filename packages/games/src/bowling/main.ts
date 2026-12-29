import { action } from '../action/action.ts';
import { at, circle, fade, line, oval, roundRect, shape, write } from '../action/paint.ts';
import { angle, BALL, FOUL, frames, H, LEFT, make, RIGHT, step, totals, W, type State } from './logic.ts';
import css from './style.css?inline';

const mark = (frame: number[], i: number): string => {
  if (frame[i] === undefined) return '';
  if (frame[i] === 10 && (i === 0 || frame[i - 1] === 10 || frame[i - 2] !== undefined)) return 'X';
  if (i && frame[i - 1] !== 10 && frame[i - 1] + frame[i] === 10) return '/';
  return frame[i] ? String(frame[i]) : '–';
};
const game = action<State>({
  width: W, height: H, make, step, css, goal: (s) => `${Math.min(10, frames(s.rolls).length + (s.phase === 'place' && s.start === 10 && s.rolls.length ? 1 : 0) || 1)}/10`,
  draw(g, s) {
    fade(g, W, H, '#1c1e33', '#343858');
    roundRect(g, LEFT - 26, 0, RIGHT - LEFT + 52, H, 0, '#3f4256');
    roundRect(g, LEFT, 0, RIGHT - LEFT, H, 0, '#e3b06c');
    for (let i = 0; i < 10; i++) roundRect(g, LEFT + i * 18, 0, 18, H, 0, i % 2 ? '#d9a35c' : '#e6b775');
    roundRect(g, LEFT, FOUL + 24, RIGHT - LEFT, 4, 0, '#5a3517');
    for (let i = -2; i <= 2; i++) shape(g, '#8a4f22', [180 + i * 32, 372 + Math.abs(i) * 16], [174 + i * 32, 390 + Math.abs(i) * 16], [186 + i * 32, 390 + Math.abs(i) * 16]);
    if (s.phase === 'aim') {
      const a = angle(s.clock);
      for (let k = 1; k < 13; k++) circle(g, s.x + Math.sin(a) * k * 27, s.y - Math.cos(a) * k * 27, 4.5 - k * 0.15, '#fff');
    }
    const ball = () => at(g, s.x, s.y, s.spin * s.clock * 5, 1, () => {
      oval(g, 3, 6, BALL, BALL, '#0004');
      circle(g, 0, 0, BALL, '#3056d3');
      circle(g, -5, -6, 5, '#8ba6ff');
      const roll = s.phase === 'roll' ? (s.y / 9) % 6.28 : 0;
      for (const [x, y] of [[-4, 1], [3, 0], [0, 7]]) circle(g, x, y + Math.sin(roll) * 5, 2.4, '#0f1c4d');
    });
    if (s.y < 160) ball();
    for (const p of s.pins) {
      if (p.down && p.age > 0.9) continue;
      g.globalAlpha = p.down ? Math.max(0, 1 - p.age) : 1;
      at(g, p.x, p.y, p.down ? Math.atan2(p.vx, -p.vy) + Math.min(1.5, p.age * 4) : 0, 1, () => {
        oval(g, 4, 8, 10, 6, '#0003');
        oval(g, 0, 2, 9.5, 12, '#fdfcf7');
        oval(g, 0, -12, 6, 8, '#fdfcf7');
        line(g, '#d8382c', 2.6, [-5, -8], [5, -8]);
      });
      g.globalAlpha = 1;
    }
    if (s.y >= 160) ball();
    // Score card.
    const list = frames(s.rolls);
    const sums = totals(s.rolls);
    for (let i = 0; i < 10; i++) {
      const w = i === 9 ? 45 : 34;
      roundRect(g, 5 + i * 34, 576, w - 2, 40, 4, i === Math.max(0, list.length - 1) ? '#fff6d8' : '#f4f4f8');
      const f = list[i] ?? [];
      for (let k = 0; k < (i === 9 ? 3 : 2); k++) write(g, mark(f, k), 13 + i * 34 + k * 15, 587, 13, '#29304a');
      write(g, sums[i] ?? '', 4 + i * 34 + w / 2, 605, 14, '#c2410c');
    }
    if (s.phase === 'sweep') write(g, s.pins.every((p) => p.down) ? (s.start === 10 ? 'X' : '/') : s.rolls.at(-1)!, 180, 270, 88, '#7a2e0e');
  },
});
export default game.default;
export { css };
