import { onDirection, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { COLUMNS, create, hop, itemX, step, type State } from './logic.ts';
import css from './style.css?inline';

const CELL = 40;
const WIDTH = COLUMNS * CELL;
const HEIGHT = 12.5 * CELL;
const CARS = ['#ef4b4b', '#3f8cff', '#ffc933', '#f7f7f7', '#a56bff'];

const main: GameMain = (shell) => {
  let s: State = create(Math.random);
  let jump = 1; // 0 to 1 while a hop is shown
  let from = { x: 4, row: 1 };
  let facing: 'up' | 'down' | 'left' | 'right' = 'up';
  let swiped = false;

  const stats = () => {
    shell.stat('score', s.best);
    shell.stat('best', Math.max(s.best, shell.client.bests.classic ?? 0));
  };
  const go = (direction: typeof facing) => {
    if (!game.playing) return;
    facing = direction;
    const before = { x: s.x, row: s.row };
    if (!hop(s, direction, Math.random)) return;
    from = before;
    jump = 0;
    shell.sound('tap');
    stats();
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create(Math.random);
      jump = 1;
      facing = 'up';
      stats();
    },
    update(dt) {
      jump = Math.min(1, jump + dt * 9);
      step(s, dt);
      if (s.dead) game.end(s.best);
    },
    draw(g) {
      const top = (row: number) => HEIGHT - (row - s.camera + 1.5) * CELL;
      const first = Math.max(0, Math.floor(s.camera) - 2);
      for (let r = first; r < first + 17 && r < s.rows.length; r++) {
        const row = s.rows[r];
        const y = top(r);
        roundRect(g, 0, y, WIDTH, CELL + 1, 0, row.kind === 'grass' ? (r % 2 ? '#8fcb5e' : '#86c256') : row.kind === 'road' ? '#4b5060' : '#3aa5dc');
        if (row.kind === 'road' && s.rows[r - 1]?.kind === 'road') {
          g.fillStyle = '#ffffff80';
          for (let x = 8; x < WIDTH; x += 48) g.fillRect(x, y + CELL - 1.5, 24, 3);
        }
        if (row.kind === 'river') {
          g.fillStyle = '#ffffff38';
          for (let i = 0; i < 4; i++) g.fillRect(((i * 97 + s.time * row.speed * 26 + r * 31) % (WIDTH + 30) + WIDTH + 30) % (WIDTH + 30) - 30, y + 9 + (i % 3) * 10, 22, 3);
        }
        for (const item of row.items) {
          const x = itemX(item.x) * CELL;
          const w = item.width * CELL;
          if (x > WIDTH || x + w < 0) continue;
          if (row.kind === 'river') {
            roundRect(g, x, y + 5, w, CELL - 10, 12, '#8a5a33');
            roundRect(g, x + 4, y + 9, w - 18, 6, 3, '#a97345');
            g.fillStyle = '#d9a66c';
            g.beginPath();
            g.ellipse(x + w - 9, y + CELL / 2, 6, 12, 0, 0, 7);
            g.fill();
          } else {
            const front = row.speed > 0;
            roundRect(g, x + 2, y + 6, w - 4, CELL - 12, 8, CARS[(row.colour + Math.floor(item.width * 3)) % 5]);
            roundRect(g, x + (front ? w * 0.52 : w * 0.24), y + 10, w * 0.24, CELL - 20, 4, '#26323f');
            g.fillStyle = '#fff3b0';
            for (const dy of [9, CELL - 14]) g.fillRect(front ? x + w - 6 : x + 3, y + dy, 3, 5);
          }
        }
        for (const tree of row.trees) {
          const x = (tree + 0.5) * CELL;
          roundRect(g, x - 4, y + 22, 8, 14, 2, '#7a5230');
          circle(g, x, y + 13, 16, '#2f7d3b');
          circle(g, x - 4, y + 8, 8, '#419a4e');
        }
      }
      const k = jump;
      const x = (from.x + (s.x - from.x) * k + 0.5) * CELL;
      const y = top(from.row + (s.row - from.row) * k) + CELL / 2 - Math.sin(k * Math.PI) * 11;
      if (s.dead === 'water') {
        g.strokeStyle = '#fff';
        g.lineWidth = 3;
        for (const r of [9, 17]) {
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.stroke();
        }
        return;
      }
      g.save();
      g.translate(x, y);
      if (s.dead === 'car') g.scale(1.25, 0.5);
      g.rotate({ up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[facing]);
      circle(g, 0, 2, 14, '#00000026');
      roundRect(g, -12, -11, 24, 25, 10, '#fff8e8');
      shape(g, '#ff9a3d', [-4, -10], [0, -17], [4, -10]);
      circle(g, -6, -6, 2.4, '#26323f');
      circle(g, 6, -6, 2.4, '#26323f');
      shape(g, '#e2433f', [-3, -4], [0, -9], [3, -4], [0, 3]);
      roundRect(g, -15, -2, 5, 12, 3, '#ecdcb8');
      roundRect(g, 10, -2, 5, 12, 3, '#ecdcb8');
      g.restore();
    },
    pointer(kind) {
      if (kind === 'down') swiped = false;
      // A press without a swipe is one step ahead.
      if (kind === 'up' && !swiped) go('up');
    },
    key: (code, down) => {
      if (code !== 'Space') return false;
      if (down) go('up');
      return true;
    },
  });
  onDirection(shell.stage, (direction) => {
    swiped = true;
    go(direction);
  });
  game.intro();
};
export { css };
export default main;
