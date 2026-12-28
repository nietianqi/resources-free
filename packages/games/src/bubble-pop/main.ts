import type { GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect } from '../canvas-stage.ts';
import { centre, create, HEIGHT, LAST_ROW, PATIENCE, R, ROW, settle, SHOOTER, trace, WIDTH, type State } from './logic.ts';
import css from './style.css?inline';

const COLOURS = ['#ff5a6e', '#3f9bff', '#ffc933', '#45c97a', '#a97bf0', '#ff914d'];
const DARK = ['#c9364a', '#2473cc', '#d19a0c', '#2b9a57', '#7f51c9', '#d1672a'];
interface Loose { x: number; y: number; vx: number; vy: number; colour: number; age: number; pop: boolean }

const main: GameMain = (shell) => {
  let state: State = create(Math.random);
  let angle = 0;
  let aiming = false;
  let turning = 0;
  let shot: { path: { x: number; y: number }[]; at: number; row: number; column: number } | null = null;
  let loose: Loose[] = [];
  let slide = 0;

  const bubble = (g: CanvasRenderingContext2D, x: number, y: number, colour: number, r = R) => {
    circle(g, x, y, r - 0.6, DARK[colour]);
    circle(g, x, y - r * 0.08, r * 0.87, COLOURS[colour]);
    g.fillStyle = '#ffffff90';
    g.beginPath();
    g.ellipse(x - r * 0.32, y - r * 0.42, r * 0.24, r * 0.15, -0.6, 0, 7);
    g.fill();
    // A small sign, for players who cannot tell the colours apart.
    g.fillStyle = '#0000003d';
    g.beginPath();
    if (colour === 0) g.arc(x, y + 2, r * 0.26, 0, 7);
    else if (colour === 1) g.rect(x - 4.5, y - 2.5, 9, 9);
    else if (colour === 5) g.rect(x - 6, y, 12, 4);
    else for (let i = 0; i < colour + 1; i++) g.lineTo(x + Math.sin((i * 2 * Math.PI) / (colour + 1)) * r * 0.34, y + 2 - Math.cos((i * 2 * Math.PI) / (colour + 1)) * r * 0.34);
    g.fill();
  };
  const stats = () => {
    shell.stat('score', state.score);
    shell.stat('best', Math.max(state.score, shell.client.bests.classic ?? 0));
  };
  const shoot = () => {
    if (shot) return;
    shot = { ...trace(state, angle), at: 0 };
    shell.sound('move');
  };
  const land = () => {
    const { row, column } = shot!;
    shot = null;
    const before = state.shift;
    const result = settle(state, row, column, Math.random);
    const free = (pop: boolean) => (b: { row: number; column: number; colour: number }): Loose => ({ ...centre(before, b.row, b.column), colour: b.colour, vx: (Math.random() - 0.5) * 130, vy: pop ? 0 : -90 * Math.random(), age: 0, pop });
    loose.push(...result.popped.map(free(true)), ...result.fell.map(free(false)));
    if (result.rowAdded) slide = 1;
    shell.sound(result.fell.length ? 'bonus' : result.popped.length ? 'score' : 'tap');
    stats();
    if (result.lost) game.end(state.score);
  };
  const aim = (x: number, y: number) => (angle = Math.max(-1.35, Math.min(1.35, Math.atan2(x - SHOOTER.x, Math.max(6, SHOOTER.y - y)))));

  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      state = create(Math.random);
      shot = null;
      loose = [];
      angle = slide = turning = 0;
      aiming = false;
      stats();
    },
    update(dt) {
      angle = Math.max(-1.35, Math.min(1.35, angle + turning * dt * 1.5));
      slide = Math.max(0, slide - dt * 5);
      for (const b of loose) {
        b.age += dt;
        b.vy += b.pop ? 0 : 900 * dt;
        b.x += b.pop ? 0 : b.vx * dt;
        b.y += b.vy * dt;
      }
      loose = loose.filter((b) => (b.pop ? b.age < 0.16 : b.y < HEIGHT + 30));
      if (shot) {
        shot.at += dt * 290;
        if (shot.at >= shot.path.length - 1) land();
      }
    },
    draw(g) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, '#233a6b');
      g.fillStyle = '#ffffff10';
      for (let y = 0; y < HEIGHT; y += 40) g.fillRect(0, y, WIDTH, 20);
      g.setLineDash([8, 8]);
      g.strokeStyle = '#ff8f8f90';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, LAST_ROW * ROW + 6);
      g.lineTo(WIDTH, LAST_ROW * ROW + 6);
      g.stroke();
      g.setLineDash([]);
      state.rows.forEach((line, r) => line.forEach((colour, c) => {
        if (colour === null) return;
        const { x, y } = centre(state.shift, r, c);
        bubble(g, x, y - slide * ROW, colour);
      }));
      if (!shot && game.playing) {
        const { path } = trace(state, angle);
        g.fillStyle = '#ffffffb0';
        for (let i = 10; i < Math.min(path.length - 1, aiming || turning ? 400 : 60); i += 6) g.fillRect(path[i].x - 1.5, path[i].y - 1.5, 3, 3);
        const end = path[path.length - 1];
        g.strokeStyle = '#ffffff70';
        g.beginPath();
        g.arc(end.x, end.y, R - 2, 0, 7);
        g.stroke();
      }
      for (const b of loose) bubble(g, b.x, b.y, b.colour, b.pop ? R * (1 + b.age * 2.5) : R);
      circle(g, SHOOTER.x, SHOOTER.y + 6, 30, '#15264a');
      if (shot) {
        const p = shot.path[Math.min(shot.path.length - 1, Math.floor(shot.at))];
        bubble(g, p.x, p.y, state.current);
      } else bubble(g, SHOOTER.x, SHOOTER.y, state.current);
      bubble(g, SHOOTER.x - 62, SHOOTER.y + 10, state.next, 12);
      // Misses left before a new row comes down.
      for (let i = 0; i < PATIENCE; i++) circle(g, SHOOTER.x + 66 + i * 17, SHOOTER.y + 12, 5, i < PATIENCE - state.misses ? '#ffd76a' : '#ffffff28');
    },
    pointer(kind, x, y) {
      if (kind === 'move' && !aiming && !shot) return aim(x, y);
      if (kind === 'down') aiming = true;
      if (aiming) aim(x, y);
      if (kind === 'up' && aiming) {
        aiming = false;
        if (y < SHOOTER.y - 4) shoot();
      }
    },
    key(code, down) {
      if (code === 'ArrowLeft' || code === 'ArrowRight') {
        const side = code === 'ArrowLeft' ? -1 : 1;
        if (down) turning = side;
        else if (turning === side) turning = 0;
        return true;
      }
      if (code !== 'Space' && code !== 'ArrowUp') return false;
      if (down) shoot();
      return true;
    },
  });
  game.intro();
};
export { css };
export default main;
