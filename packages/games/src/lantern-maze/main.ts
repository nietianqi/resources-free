import { onDirection, type Direction, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect } from '../canvas-stage.ts';
import { COLUMNS, create, ROWS, spot, step, type State } from './logic.ts';
import css from './style.css?inline';

const T = 22;
const WAYS: Record<Direction, number> = { up: 0, right: 1, down: 2, left: 3 };
const PAINT = ['#ff6b6b', '#ff9ad5', '#5fd9e8', '#ffa94d'];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  let s: State = create(Math.random);
  /** Which way the firefly looks while it stands still. */
  let look = 1;
  const stats = () => {
    shell.stat('score', s.score);
    shell.stat('level', s.level);
    shell.stat('lives', s.lives);
    shell.stat('best', client.bests.classic ?? 0);
  };
  const game = arcade(shell, {
    width: COLUMNS * T,
    height: ROWS * T,
    reset() {
      s = create(Math.random);
      look = 1;
      stats();
    },
    update(dt) {
      const events = step(s, dt, Math.random);
      if (s.player.way >= 0) look = s.player.way;
      for (const event of events) shell.sound(({ light: 'tap', lantern: 'bonus', moth: 'score', caught: 'bad', over: 'hit', level: 'win' } as const)[event]);
      if (events.length) stats();
      if (events.includes('over')) game.end(s.score, { detail: `${t('level')} ${s.level} · ${t('score')}: ${s.score}` });
    },
    draw(g, seconds) {
      g.fillStyle = '#101c33';
      g.fillRect(0, 0, COLUMNS * T, ROWS * T);
      s.open.forEach((free, cell) => {
        if (free) return;
        const x = (cell % COLUMNS) * T;
        const y = Math.floor(cell / COLUMNS) * T;
        roundRect(g, x + 1, y + 1, T - 2, T - 2, 7, '#2e6b4f');
        // Neighboring bushes grow together into one hedge.
        if (cell % COLUMNS < COLUMNS - 1 && !s.open[cell + 1]) roundRect(g, x + T / 2, y + 1, T, T - 2, 0, '#2e6b4f');
        if (cell + COLUMNS < s.open.length && !s.open[cell + COLUMNS]) roundRect(g, x + 1, y + T / 2, T - 2, T, 0, '#2e6b4f');
        circle(g, x + 7 + (cell % 3) * 3, y + 7 + (cell % 4) * 2, 2.2, '#4b9a72');
      });
      const at = (cell: number): [number, number] => [((cell % COLUMNS) + 0.5) * T, (Math.floor(cell / COLUMNS) + 0.5) * T];
      for (const cell of s.lights) circle(g, ...at(cell), 2.4, '#ffe9a8');
      for (const cell of s.lanterns) {
        const [x, y] = at(cell);
        circle(g, x, y, 9 + Math.sin(seconds * 5) * 1.5, '#ffc93340');
        roundRect(g, x - 5, y - 6, 10, 12, 3, '#ffc933');
        roundRect(g, x - 3, y - 9, 6, 3, 1, '#c98a1b');
      }
      for (const moth of s.moths) {
        const [cx, cy] = spot(moth);
        const x = (cx + 0.5) * T;
        const y = (cy + 0.5) * T;
        const flap = Math.sin(seconds * 16 + moth.kind) * 2;
        const ending = moth.scared && s.scare < 1.6 && Math.floor(seconds * 6) % 2;
        const paint = moth.scared ? (ending ? '#fff' : '#7f8fd8') : PAINT[moth.kind];
        for (const side of [-1, 1]) {
          g.fillStyle = paint;
          g.beginPath();
          g.ellipse(x + side * 6, y - 2, 7 - Math.abs(flap) * 0.6, 8, side * 0.5, 0, Math.PI * 2);
          g.fill();
          circle(g, x + side * 6, y - 3, 2.2, '#0003');
        }
        roundRect(g, x - 2.5, y - 7, 5, 14, 2.5, '#2a2438');
        for (const side of [-1, 1]) circle(g, x + side * 2.6, y - 6, 2, '#fff');
      }
      const [px, py] = spot(s.player);
      const x = (px + 0.5) * T;
      const y = (py + 0.5) * T;
      circle(g, x, y, 17, '#fff2a030');
      circle(g, x, y, 12, '#fff2a040');
      const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][look];
      for (const side of [-1, 1]) {
        g.fillStyle = '#e8f6ffb0';
        g.beginPath();
        g.ellipse(x - dx * 2 + dy * side * 6, y - dy * 2 + dx * side * 6, 6, 3.5 + Math.sin(seconds * 24), Math.atan2(dx * side, dy * side), 0, Math.PI * 2);
        g.fill();
      }
      circle(g, x - dx * 4, y - dy * 4, 6, '#ffe14d');
      circle(g, x + dx * 3, y + dy * 3, 5, '#5a4636');
      for (const side of [-1, 1]) circle(g, x + dx * 5 + dy * side * 2.4, y + dy * 5 + dx * side * 2.4, 1.6, '#fff');
      if (s.wait > 0 && game.playing) {
        roundRect(g, COLUMNS * T / 2 - 60, 12.2 * T, 120, 30, 9, '#0d1526e0');
        g.fillStyle = '#ffc933';
        g.font = '700 16px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(`${t('level')} ${s.level}`, COLUMNS * T / 2, 12.2 * T + 16);
      }
    },
  });
  onDirection(shell.stage, (direction) => {
    if (game.playing) s.want = WAYS[direction];
  });
  stats();
  game.intro();
};
export { css };
export default main;
