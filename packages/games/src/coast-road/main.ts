import { h, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { create, curveAt, heightAt, LANES, scoreOf, SEG, STAGE, step, TOP_SPEED, type State } from './logic.ts';
import css from './style.css?inline';

const WIDTH = 440;
const HEIGHT = 480;
const HORIZON = 205;
const FAR = 75;
const PAINT = ['#3f7fe8', '#f3f5f7', '#ffb52e', '#31a88a'];
/** Sky, sea and land change with every stage. */
const MOODS = [
  ['#7fd0f2', '#2f8fc4', '#e9d08c', '#dfc27a'], ['#ffd19a', '#c76f7c', '#d9b173', '#cda264'],
  ['#b9b2f0', '#5a5fae', '#7fae73', '#74a368'], ['#26305c', '#1a2145', '#4a5a5c', '#435255'],
];

const main: GameMain = (shell) => {
  const { t } = shell;
  let s: State = create();
  let target: number | null = null;
  let braking = false;
  let lean = 0;
  let ticks = 0;
  const held = new Set<string>();
  const stats = () => {
    shell.stat('time', Math.ceil(s.time));
    shell.stat('level', s.stage);
    shell.stat('speed', Math.round(s.speed * 3.6));
    shell.stat('score', scoreOf(s));
  };
  /** Rear view of a car, drawn around the middle of its wheels. */
  const car = (g: CanvasRenderingContext2D, x: number, y: number, k: number, colour: string, turn = 0) => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    roundRect(g, -46, -8, 92, 12, 6, '#00000045');
    for (const side of [-1, 1]) roundRect(g, side * 34 - 9, -22, 18, 24, 4, '#15181f');
    roundRect(g, -44, -40, 88, 30, 9, colour);
    shape(g, colour, [-32 + turn * 5, -62], [32 + turn * 5, -62], [40, -36], [-40, -36]);
    shape(g, '#1f2c3d', [-27 + turn * 5, -58], [27 + turn * 5, -58], [33, -40], [-33, -40]);
    for (const side of [-1, 1]) roundRect(g, side * 32 - 8, -31, 16, 8, 3, '#ff4338');
    roundRect(g, -13, -28, 26, 9, 2, '#f7f3df');
    g.restore();
  };
  const palm = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    shape(g, '#8a6239', [-6, 0], [6, 0], [12, -150], [4, -152]);
    for (const [dx, dy] of [[-62, -128], [-46, -178], [4, -200], [60, -180], [74, -132]]) shape(g, '#2f8a4d', [8, -152], [dx * 0.6 + 4, dy - 12], [dx + 8, dy], [dx * 0.5 + 6, dy + 14]);
    g.restore();
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      target = null;
      braking = false;
      lean = 0;
      held.clear();
      stats();
    },
    update(dt) {
      const steer = target ?? Number(held.has('right')) - Number(held.has('left'));
      lean += (steer - lean) * Math.min(1, dt * 9);
      const event = step(s, dt, steer, braking || held.has('down'), Math.random);
      if (event === 'stage') shell.sound('bonus');
      if (event === 'pass') shell.sound('tap');
      if (event === 'crash') shell.sound('hit');
      if (++ticks % 12 === 0 || event) stats();
      if (event === 'end') game.end(scoreOf(s), { detail: `${t('level')} ${s.stage} · ${t('score')}: ${scoreOf(s)}` });
    },
    draw(g) {
      const [sky, sea, land, land2] = MOODS[(s.stage - 1) % MOODS.length];
      const first = Math.floor(s.z / SEG);
      const within = s.z / SEG - first;
      const eye = heightAt(first) * (1 - within) + heightAt(first + 1) * within + 11;
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, sky);
      let heading = 0;
      for (let i = 0; i < 30; i++) heading += curveAt(first + i);
      circle(g, WIDTH * 0.68 - heading * 5, 96, 34, '#fff4c4');
      roundRect(g, 0, HORIZON - 26, WIDTH, HEIGHT, 0, sea);
      // Project the strips, then paint them from far to near.
      let bend = 0;
      let drift = 0;
      const strips: { x: number; y: number; w: number; k: number; n: number }[] = [];
      for (let i = 0; i <= FAR; i++) {
        const z = Math.max(0.35, i - within + 1.1) * SEG;
        const k = 300 / z;
        strips.push({ x: WIDTH / 2 + (drift - s.x * 8.2) * k * 0.5, y: Math.round(HORIZON + (eye - heightAt(first + i)) * k * 0.62), w: 8.2 * k * 0.5, k, n: first + i });
        bend += curveAt(first + i) * 0.115;
        drift += bend;
      }
      for (let i = FAR - 1; i >= 0; i--) {
        const a = strips[i];
        const b = strips[i + 1];
        if (b.y < a.y) {
          const band = (a.n >> 2) % 2 === 0;
          const slab = (colour: string, wide: number) => shape(g, colour, [a.x - a.w * wide, a.y + 1], [a.x + a.w * wide, a.y + 1], [b.x + b.w * wide, b.y - 0.8], [b.x - b.w * wide, b.y - 0.8]);
          g.fillStyle = band ? land : land2;
          g.fillRect(0, b.y, WIDTH, a.y - b.y + 1);
          slab(band ? '#f6f6f0' : '#e2483d', 1.13);
          const gate = Math.floor((a.n * SEG) / STAGE) !== Math.floor(((a.n + 1) * SEG) / STAGE);
          slab(gate ? '#ffffff' : band ? '#555b68' : '#50566a', 1);
          if (band && !gate) for (const lane of [-0.33, 0.33]) shape(g, '#e9ebf0', [a.x + a.w * (lane - 0.012), a.y], [a.x + a.w * (lane + 0.012), a.y], [b.x + b.w * (lane + 0.012), b.y], [b.x + b.w * (lane - 0.012), b.y]);
        }
        if (a.n % 9 === 0) palm(g, a.x + a.w * (a.n % 2 ? 1.6 : -1.6), a.y, a.k * 0.033);
        for (const other of s.cars) {
          if (Math.floor(other.z / SEG) !== a.n || i < 1) continue;
          const f = other.z / SEG - a.n;
          car(g, a.x + (b.x - a.x) * f + (a.w + (b.w - a.w) * f) * LANES[other.lane], a.y + (b.y - a.y) * f, (a.k + (b.k - a.k) * f) * 0.0235, PAINT[other.colour]);
        }
      }
      if (s.safe && Math.floor(s.safe * 10) % 2) return;
      const shake = Math.abs(s.x) > 1.05 && s.speed > 5 ? Math.sin(s.z * 2) * 3 : 0;
      car(g, WIDTH / 2 + lean * 8, HEIGHT - 24 + shake, 1.2, '#e63946', lean);
      if (s.speed > TOP_SPEED * 0.97) for (const x of [30, WIDTH - 30]) roundRect(g, x, 330 + ((s.z * 9) % 120), 3, 34, 2, '#ffffff60');
    },
    pointer(kind, x) {
      if (kind === 'up') target = null;
      else if (kind === 'down' || target !== null) target = Math.max(-1, Math.min(1, (x - WIDTH / 2) / 95));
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
