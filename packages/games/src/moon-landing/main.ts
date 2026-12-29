import { action } from '../action/action.ts';
import { at, circle, fade, line, roundRect, shape, write } from '../action/paint.ts';
import { H, make, SAFE, step, W, type State } from './logic.ts';
import css from './style.css?inline';

const game = action<State>({
  width: W, height: H, make, step, css, lives: (s) => s.ships, level: (s) => s.level,
  draw(g, s, time) {
    fade(g, W, H, '#070b1c', '#1a2242');
    for (let i = 0; i < 80; i++) circle(g, (i * 149) % W, (i * 97) % 360, 0.7 + (i % 3) * 0.4, `rgba(230,236,255,${0.35 + (i % 4) * 0.15})`);
    circle(g, 355, 88, 32, '#4a90d9');
    shape(g, '#67b26f', [335, 78], [352, 66], [365, 80], [350, 96]);
    circle(g, 368, 100, 8, '#67b26f');
    shape(g, '#7b8299', [0, H], ...s.ground, [W, H]);
    line(g, '#c7ccdb', 3, ...s.ground);
    for (let i = 0; i < 9; i++) circle(g, 25 + i * 52, 532 + (i % 3) * 9, 7 + (i % 4) * 2, '#676e85');
    for (const b of s.bases) {
      roundRect(g, b.from, b.y - 2, b.to - b.from, 7, 3, '#ffd23f');
      circle(g, b.from + 3, b.y - 6, 3, Math.floor(time * 3) % 2 ? '#ff5d5d' : '#7a2a2a');
      circle(g, b.to - 3, b.y - 6, 3, Math.floor(time * 3) % 2 ? '#7a2a2a' : '#ff5d5d');
      write(g, `×${b.times}`, (b.from + b.to) / 2, b.y + 20, 17, '#fff');
    }
    if (s.result === 'crash') {
      const k = 1.3 - s.wait;
      for (let i = 0; i < 9; i++) circle(g, s.x + Math.cos(i * 0.7) * k * 46, s.y + Math.sin(i * 0.7) * k * 34, Math.max(0, 13 - k * 9), i % 2 ? '#ff8a3c' : '#ffd23f');
    } else at(g, s.x, s.y, s.a, 1, () => {
      if (s.push) shape(g, '#ff9a3c', [-6, 9], [0, 28 + Math.sin(time * 60) * 6], [6, 9]);
      line(g, '#aeb6c8', 3, [-7, 6], [-12, 15]);
      line(g, '#aeb6c8', 3, [7, 6], [12, 15]);
      line(g, '#aeb6c8', 3, [-15, 15], [-9, 15]);
      line(g, '#aeb6c8', 3, [9, 15], [15, 15]);
      roundRect(g, -10, 0, 20, 9, 2, '#e0a63a');
      circle(g, 0, -5, 9.5, '#eef2fa');
      circle(g, 2, -6, 4, '#3f7fc4');
    });
    // Fuel, speed down and speed to the side. Green means soft enough.
    roundRect(g, 14, 14, 128, 14, 7, '#ffffff25');
    roundRect(g, 14, 14, 1.28 * s.fuel, 14, 7, s.fuel < 25 ? '#ff5d5d' : '#59d185');
    write(g, `↓ ${Math.max(0, Math.round(s.vy))}`, 14, 46, 18, s.vy <= SAFE.down ? '#59d185' : '#ff7a6b', 'left');
    write(g, `${s.vx < 0 ? '←' : '→'} ${Math.abs(Math.round(s.vx))}`, 84, 46, 18, Math.abs(s.vx) <= SAFE.side ? '#59d185' : '#ff7a6b', 'left');
    if (s.result === 'down') write(g, `+${s.gain}`, W / 2, 220, 48, '#ffe27a');
  },
});

export default game.default;
export { css };
