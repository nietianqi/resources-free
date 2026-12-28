import type { GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { create, HEIGHT, RADIUS, SPEED, step, WIDTH, type State } from './logic.ts';
import css from './style.css?inline';

const main: GameMain = (shell) => {
  let s: State = create();
  let drag: { x: number; y: number } | null = null;
  let want = { x: 0, y: 0 };
  let booms: { x: number; y: number; age: number; big: boolean }[] = [];
  const held = new Set<string>();
  const stars = Array.from({ length: 60 }, () => ({ x: Math.random() * WIDTH, y: Math.random() * HEIGHT, far: 0.25 + Math.random() * 0.75 }));

  const stats = () => {
    shell.stat('score', s.score);
    shell.stat('lives', '♥'.repeat(Math.max(0, s.lives)) || '–');
    shell.stat('best', Math.max(s.score, shell.client.bests.classic ?? 0));
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      booms = [];
      held.clear();
      drag = null;
      want = { x: 0, y: 0 };
      stats();
    },
    update(dt) {
      const keyX = Number(held.has('right')) - Number(held.has('left'));
      const keyY = Number(held.has('down')) - Number(held.has('up'));
      let dx = keyX * SPEED * dt;
      let dy = keyY * SPEED * dt;
      if (drag) {
        // The ship follows the movement of the finger, so it is never hidden below it.
        dx = Math.max(-SPEED * 2.4 * dt, Math.min(SPEED * 2.4 * dt, want.x));
        dy = Math.max(-SPEED * 2.4 * dt, Math.min(SPEED * 2.4 * dt, want.y));
        want.x -= dx;
        want.y -= dy;
      }
      for (const boom of booms) boom.age += dt;
      booms = booms.filter((boom) => boom.age < 0.45);
      const before = s.score;
      const events = step(s, dt, dx, dy, Math.random);
      for (const event of events) {
        if (event.type === 'boom') {
          booms.push({ x: event.x, y: event.y, big: event.big, age: 0 });
          shell.sound('tap');
        } else if (event.type !== 'dead') shell.sound(event.type === 'bonus' ? 'bonus' : 'hit');
      }
      if (events.length || s.score !== before) stats();
      if (events.some((event) => event.type === 'dead')) game.end(s.score);
    },
    draw(g, time) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, '#0d1230');
      for (const star of stars) {
        g.fillStyle = `rgba(200,215,255,${star.far})`;
        g.fillRect(star.x, (star.y + time * 90 * star.far) % HEIGHT, 2, 2 + star.far * 4);
      }
      for (const { x, y } of s.shots) roundRect(g, x - 2, y - 8, 4, 14, 2, '#7ff0ff');
      for (const { kind, x, y } of s.bonuses) {
        circle(g, x, y, 14, kind === 'life' ? '#ff5a7a' : '#ffc933');
        if (kind === 'life') shape(g, '#fff', [x, y + 7], [x - 7, y - 1], [x - 3.5, y - 5], [x, y - 2], [x + 3.5, y - 5], [x + 7, y - 1]);
        else shape(g, '#4a3500', [x, y - 8], [x + 7, y + 1], [x + 3, y + 1], [x + 3, y + 7], [x - 3, y + 7], [x - 3, y + 1], [x - 7, y + 1]);
      }
      for (const e of s.enemies) {
        const r = RADIUS[e.kind];
        const lit = e.hit > 0;
        if (e.kind === 'rock') {
          g.save();
          g.translate(e.x, e.y);
          g.rotate(e.age * 0.7);
          shape(g, lit ? '#fff' : '#8d7f95', ...[1, 0.86, 1.04, 0.9, 1, 0.82, 1.02, 0.92].map((k, i): [number, number] => [Math.cos((i * Math.PI) / 4) * r * k, Math.sin((i * Math.PI) / 4) * r * k]));
          circle(g, -6, -5, 5, '#6d6176');
          circle(g, 7, 6, 3.5, '#6d6176');
          g.restore();
        } else if (e.kind === 'drone') {
          shape(g, lit ? '#fff' : '#ff5a7a', [e.x, e.y + r], [e.x - r, e.y - r * 0.7], [e.x, e.y - r * 0.2], [e.x + r, e.y - r * 0.7]);
          circle(g, e.x, e.y + 2, 4, '#fff0b8');
        } else {
          roundRect(g, e.x - r, e.y - 7, r * 2, 14, 7, lit ? '#fff' : '#a56bff');
          circle(g, e.x, e.y - 2, 11, lit ? '#fff' : '#c79bff');
          circle(g, e.x, e.y + 8, 5, '#3a1a6b');
        }
      }
      for (const { x, y } of s.bullets) {
        circle(g, x, y, 6, '#ff914d');
        circle(g, x, y, 3, '#fff3c4');
      }
      if (s.lives > 0 && (!s.safe || Math.floor(s.safe * 12) % 2 === 0)) {
        shape(g, '#ff9a3d', [s.x - 5, s.y + 12], [s.x, s.y + 20 + Math.sin(time * 40) * 5], [s.x + 5, s.y + 12]);
        shape(g, '#3f9bff', [s.x, s.y - 4], [s.x - 19, s.y + 14], [s.x + 19, s.y + 14]);
        shape(g, '#eaf3ff', [s.x, s.y - 21], [s.x - 8, s.y + 14], [s.x + 8, s.y + 14]);
        circle(g, s.x, s.y - 1, 4, '#2a63c9');
      }
      for (const { x, y, age, big } of booms) {
        g.globalAlpha = 1 - age / 0.45;
        circle(g, x, y, (big ? 34 : 22) * Math.sqrt(age / 0.45), '#ffc933');
        circle(g, x, y, (big ? 20 : 12) * Math.sqrt(age / 0.45), '#fff');
        g.globalAlpha = 1;
      }
    },
    pointer(kind, x, y) {
      if (kind === 'down') {
        drag = { x, y };
        want = { x: 0, y: 0 };
      } else if (kind === 'up') drag = null;
      else if (drag) {
        want.x += x - drag.x;
        want.y += y - drag.y;
        drag = { x, y };
      }
    },
    key(code, down) {
      const name = ({ ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' } as Record<string, string>)[code];
      if (!name) return code === 'Space';
      if (down) held.add(name);
      else held.delete(name);
      return true;
    },
  });
  game.intro();
};
export { css };
export default main;
