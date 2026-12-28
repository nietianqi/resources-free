import type { GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { AMMO, BASES, create, fire, GROUND, HEIGHT, HOMES, radius, step, WIDTH, type State } from './logic.ts';
import css from './style.css?inline';

const main: GameMain = (shell) => {
  const { t } = shell;
  let s: State = create();
  let aim = { x: WIDTH / 2, y: 240, shown: false };
  const held = new Set<string>();
  const stats = () => {
    shell.stat('wave', s.wave);
    shell.stat('score', s.score);
    shell.stat('best', Math.max(s.score, shell.client.bests.classic ?? 0));
  };
  const shoot = (x: number, y: number) => shell.sound(fire(s, x, y) ? 'move' : 'bad');
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      aim = { x: WIDTH / 2, y: 240, shown: false };
      held.clear();
      stats();
    },
    update(dt) {
      const dx = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
      const dy = Number(held.has('ArrowDown')) - Number(held.has('ArrowUp'));
      if (dx || dy) aim = { x: Math.max(8, Math.min(WIDTH - 8, aim.x + dx * 330 * dt)), y: Math.max(8, Math.min(GROUND - 30, aim.y + dy * 330 * dt)), shown: true };
      const event = step(s, dt, Math.random);
      if (event === 'kill') shell.sound('score');
      if (event === 'loss') shell.sound('hit');
      if (event === 'cleared') shell.sound('bonus');
      if (event) stats();
      if (event === 'lost') game.end(s.score, { detail: `${t('wave')} ${s.wave} · ${t('score')}: ${s.score}`, delay: 900 });
    },
    draw(g, time) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, '#151d3f');
      for (let i = 0; i < 60; i++) circle(g, (i * 83) % WIDTH, (i * 137) % 400, i % 7 ? 0.9 : 1.7, Math.sin(time * 2 + i) > 0.7 ? '#fff' : '#ffffff80');
      circle(g, 360, 70, 26, '#f4ead0');
      circle(g, 371, 62, 23, '#151d3f');
      g.fillStyle = '#26335f';
      g.beginPath();
      g.moveTo(0, GROUND);
      for (let x = 0; x <= WIDTH; x += 20) g.lineTo(x, GROUND - 32 - Math.sin(x / 41) * 15 - Math.sin(x / 17) * 5);
      g.lineTo(WIDTH, GROUND);
      g.fill();
      roundRect(g, 0, GROUND, WIDTH, HEIGHT - GROUND, 0, '#3e5a49');
      HOMES.forEach((x, i) => {
        if (!s.homes[i]) return shape(g, '#2a3b33', [x - 15, GROUND + 1], [x - 8, GROUND - 8], [x, GROUND - 3], [x + 7, GROUND - 7], [x + 15, GROUND + 1]);
        roundRect(g, x - 13, GROUND - 19, 26, 20, 2, ['#f2d8a8', '#e9b9a0', '#cfe0ea'][i % 3]);
        shape(g, '#c8513f', [x - 17, GROUND - 18], [x, GROUND - 33], [x + 17, GROUND - 18]);
        for (const dx of [-8, 3]) roundRect(g, x + dx, GROUND - 14, 6, 7, 1, '#ffd75f');
      });
      BASES.forEach((x, i) => {
        shape(g, s.ammo[i] ? '#7d8bb8' : '#454d6b', [x - 24, GROUND + 4], [x - 13, GROUND - 14], [x + 13, GROUND - 14], [x + 24, GROUND + 4]);
        circle(g, x, GROUND - 14, 8, s.ammo[i] ? '#c5d0f2' : '#59628a');
        for (let n = 0; n < s.ammo[i]; n++) roundRect(g, x - 24 + (n % (AMMO / 2)) * 10, GROUND + 9 + Math.floor(n / (AMMO / 2)) * 13, 6, 10, 2, '#ffd75f');
      });
      g.lineCap = 'round';
      for (const m of s.meteors) {
        const size = Math.hypot(m.vx, m.vy);
        for (let i = 9; i > 0; i--) circle(g, m.x - (m.vx / size) * i * 5, m.y - (m.vy / size) * i * 5, 5 - i * 0.45, `rgb(255 ${190 - i * 16} 70 / ${0.75 - i * 0.07})`);
        circle(g, m.x, m.y, m.splits ? 7 : 5, m.splits ? '#ff8a5c' : '#ffe0a3');
      }
      for (const r of s.rockets) {
        g.strokeStyle = '#9fd4ff';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(r.fromX, GROUND - 14);
        g.lineTo(r.x, r.y);
        g.stroke();
        circle(g, r.x, r.y, 3.5, '#fff');
        g.strokeStyle = '#ffffff70';
        g.beginPath();
        g.moveTo(r.toX - 5, r.toY - 5);
        g.lineTo(r.toX + 5, r.toY + 5);
        g.moveTo(r.toX + 5, r.toY - 5);
        g.lineTo(r.toX - 5, r.toY + 5);
        g.stroke();
      }
      for (const blast of s.blasts) {
        circle(g, blast.x, blast.y, radius(blast), '#6fc3ff70');
        circle(g, blast.x, blast.y, radius(blast) * 0.7, '#d8f1ffb0');
      }
      if (aim.shown) {
        g.strokeStyle = '#ffc933';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(aim.x, aim.y, 11, 0, 7);
        g.moveTo(aim.x - 17, aim.y);
        g.lineTo(aim.x + 17, aim.y);
        g.moveTo(aim.x, aim.y - 17);
        g.lineTo(aim.x, aim.y + 17);
        g.stroke();
      }
      if (s.pause) {
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.font = '700 26px system-ui';
        g.fillText(`${t('wave')} ${s.wave + 1}`, WIDTH / 2, 215);
        g.font = '600 18px system-ui';
        g.fillText(`+${s.gain}`, WIDTH / 2, 245);
      }
    },
    pointer(kind, x, y) {
      if (kind !== 'down') return;
      aim.shown = false;
      shoot(x, y);
    },
    key(code, down) {
      if (code === 'Space') {
        if (down) {
          aim.shown = true;
          shoot(aim.x, aim.y);
        }
        return true;
      }
      if (!code.startsWith('Arrow')) return false;
      if (down) held.add(code);
      else held.delete(code);
      return true;
    },
  });
  game.intro();
};
export { css };
export default main;
