import { h, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { CAR, create, EDGE, HEIGHT, LANE, LANES, laneX, scoreOf, step, WIDTH, type State } from './logic.ts';
import css from './style.css?inline';

const PAINT = ['#3f8cff', '#ffc933', '#f4f6f8', '#45b97a', '#a56bff'];

const main: GameMain = (shell) => {
  const { t } = shell;
  let s: State = create();
  let road = 0;
  let target: number | null = null;
  let braking = false;
  let tilt = 0;
  let ticks = 0;
  const held = new Set<string>();

  const stats = () => {
    shell.stat('score', scoreOf(s));
    shell.stat('speed', `${Math.round(s.speed / 3.4)}`);
    shell.stat('lives', '♥'.repeat(Math.max(0, s.lives)) || '–');
    shell.stat('best', Math.max(scoreOf(s), shell.client.bests.classic ?? 0));
  };
  const car = (g: CanvasRenderingContext2D, x: number, y: number, length: number, colour: string, mine = false) => {
    const w = CAR.width;
    roundRect(g, x - w / 2 + 3, y + 4, w, length, 8, '#00000038');
    for (const [dx, dy] of [[-w / 2 - 2, 9], [w / 2 - 4, 9], [-w / 2 - 2, length - 22], [w / 2 - 4, length - 22]]) roundRect(g, x + dx, y + dy, 6, 13, 2, '#191d24');
    roundRect(g, x - w / 2, y, w, length, 9, colour);
    if (length > 80) {
      roundRect(g, x - w / 2 + 2, y + 2, w - 4, length - 34, 4, '#ffffffd0');
      roundRect(g, x - w / 2 + 5, y + length - 26, w - 10, 12, 3, '#243240');
    } else {
      roundRect(g, x - w / 2 + 5, y + 17, w - 10, 12, 3, '#243240');
      roundRect(g, x - w / 2 + 6, y + length - 18, w - 12, 8, 3, '#243240');
    }
    g.fillStyle = '#ff3b3b';
    for (const dx of [-w / 2 + 4, w / 2 - 11]) g.fillRect(x + dx, y + length - 4, 7, 3);
    if (mine) roundRect(g, x - 3, y + 1, 6, length - 2, 0, '#ffffffa0');
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      road = tilt = 0;
      target = null;
      braking = false;
      held.clear();
      stats();
    },
    update(dt) {
      let steer = Number(held.has('right')) - Number(held.has('left'));
      if (target !== null) steer = Math.max(-1, Math.min(1, (target - s.x) / 12));
      tilt += (steer - tilt) * Math.min(1, dt * 10);
      road += s.speed * dt;
      const { coin, crash } = step(s, dt, steer, braking || held.has('down'), Math.random);
      if (coin) shell.sound('score');
      if (crash && s.lives) shell.sound('hit');
      if (++ticks % 12 === 0 || coin || crash) stats();
      if (!s.lives) game.end(scoreOf(s));
    },
    draw(g) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, '#5d9b4c');
      g.fillStyle = '#528c42';
      for (let y = (road % 80) - 80; y < HEIGHT; y += 80) g.fillRect(0, y, WIDTH, 40);
      roundRect(g, EDGE - 6, 0, WIDTH - EDGE * 2 + 12, HEIGHT, 0, '#f1f1ea');
      roundRect(g, EDGE - 2, 0, WIDTH - EDGE * 2 + 4, HEIGHT, 0, '#464b57');
      g.fillStyle = '#e9ebf0b0';
      for (let lane = 1; lane < LANES; lane++) for (let y = (road % 70) - 70; y < HEIGHT; y += 70) g.fillRect(EDGE + lane * LANE - 2, y, 4, 34);
      for (let i = 0; i < 5; i++) {
        const y = ((road + i * 147) % 735) - 60;
        for (const x of [11, WIDTH - 11]) circle(g, x, y + (x > 99 ? 60 : 0), 10, '#2f6d36');
      }
      for (const { lane, y } of s.pickups) {
        circle(g, laneX(lane), y, 12, '#d8920f');
        circle(g, laneX(lane), y, 9, '#ffd75f');
        shape(g, '#d8920f', [laneX(lane), y - 5], [laneX(lane) + 4, y], [laneX(lane), y + 5], [laneX(lane) - 4, y]);
      }
      for (const v of s.cars) car(g, laneX(v.lane), v.y, v.length, PAINT[v.colour]);
      if (s.safe && Math.floor(s.safe * 10) % 2) return;
      g.save();
      g.translate(s.x, CAR.y + CAR.length / 2);
      g.rotate(tilt * 0.13);
      car(g, 0, -CAR.length / 2, CAR.length, '#ef3e3e', true);
      g.restore();
    },
    pointer(kind, x) {
      target = kind === 'up' ? null : kind === 'down' || target !== null ? x : null;
    },
    key(code, down) {
      const name = ({ ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', Space: 'down' } as Record<string, string>)[code];
      if (!name) return code === 'ArrowUp';
      if (down) held.add(name);
      else held.delete(name);
      return true;
    },
  });
  const brake = h('button', { type: 'button', class: 'gp-tool brake' }, t('brake'));
  brake.addEventListener('pointerdown', () => (braking = true));
  for (const name of ['pointerup', 'pointercancel', 'pointerleave']) brake.addEventListener(name, () => (braking = false));
  brake.addEventListener('contextmenu', (event) => event.preventDefault());
  shell.tools.append(brake);
  game.intro();
};
export { css };
export default main;
