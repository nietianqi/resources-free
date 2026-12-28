import { h, localized, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { create, HEIGHT, LAPS, place, ROAD, step, TRACKS, WIDTH, type Racer, type State, type TrackName } from './logic.ts';
import css from './style.css?inline';

const NAMES: TrackName[] = ['easy', 'medium', 'hard'];
const PAINT = ['#e63946', '#3f7fe8', '#ffc933', '#8f5bd6'];
const WORDS = {
  en: { lap: 'Lap', place: 'Place' }, zh: { lap: '圈数', place: '名次' }, ja: { lap: '周', place: '順位' }, es: { lap: 'Vuelta', place: 'Puesto' }, pt: { lap: 'Volta', place: 'Posição' },
};
const seconds = (n: number) => `${n.toFixed(1)} s`;

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  let track: TrackName = 'easy';
  let s: State = create(track);
  let target = 0;
  let braking = false;
  let ticks = 0;
  let marks: [number, number][] = [];
  const held = new Set<string>();
  const stats = () => {
    shell.stat('lap', `${Math.min(LAPS, Math.max(1, s.cars[0].lap + 1))}/${LAPS}`, words.lap);
    shell.stat('place', `${place(s)}/4`, words.place);
    shell.stat('time', s.time.toFixed(1));
    shell.stat('best', client.bests[track]?.toFixed(1) ?? '–');
  };
  const trace = (g: CanvasRenderingContext2D, wide: number, colour: string, dash: number[] = []) => {
    g.strokeStyle = colour;
    g.lineWidth = wide;
    g.lineJoin = 'round';
    g.setLineDash(dash);
    g.beginPath();
    for (const [x, y] of TRACKS[track]) g.lineTo(x, y);
    g.closePath();
    g.stroke();
    g.setLineDash([]);
  };
  const car = (g: CanvasRenderingContext2D, c: Racer, colour: string) => {
    g.save();
    g.translate(c.x, c.y);
    g.rotate(c.a);
    roundRect(g, -10, -5, 24, 14, 4, '#00000030');
    for (const x of [-9, 5]) for (const y of [-9, 6]) roundRect(g, x, y, 6, 3.5, 1, '#15181f');
    roundRect(g, -13, -7, 26, 14, 5, colour);
    roundRect(g, 1, -5, 5, 10, 2, '#1f2c3d');
    roundRect(g, -9, -4.5, 4, 9, 2, '#1f2c3d');
    roundRect(g, -13, -1.5, 26, 3, 0, '#ffffff90');
    g.restore();
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create(track);
      marks = [];
      target = 0;
      braking = false;
      held.clear();
      stats();
    },
    update(dt) {
      const event = step(s, dt, target || Number(held.has('right')) - Number(held.has('left')), braking || held.has('down'));
      if (event === 'go') shell.sound('bonus');
      if (event === 'lap') shell.sound('score');
      if (event === 'bump') shell.sound('bad');
      const mine = s.cars[0];
      if (ticks % 5 === 0 && Math.abs(-mine.vx * Math.sin(mine.a) + mine.vy * Math.cos(mine.a)) > 26) marks.push([mine.x, mine.y]);
      if (marks.length > 260) marks.shift();
      if (++ticks % 12 === 0 || event) stats();
      if (event === 'finish') {
        const time = Math.round(mine.done * 10) / 10;
        const rank = place(s);
        game.end(time, { won: rank === 1, mode: track, detail: `${words.place}: ${rank}/4 · ${t('time')}: ${seconds(time)}` });
      }
    },
    draw(g) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, '#6fae57');
      for (let i = 0; i < 70; i++) circle(g, (i * i * 37 + i * 91) % WIDTH, (i * i * 53 + i * 17) % HEIGHT, 5 + (i % 3) * 3, i % 2 ? '#68a551' : '#77b75f');
      trace(g, ROAD * 2 + 10, '#f4f4ee');
      trace(g, ROAD * 2 + 10, '#e2483d', [14, 14]);
      trace(g, ROAD * 2, '#575d6b');
      trace(g, 2, '#ffffff38', [10, 16]);
      const [a, b] = [TRACKS[track][0], TRACKS[track][1]];
      g.save();
      g.translate(a[0], a[1]);
      g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
      for (let y = 0; y < 8; y++) for (let x = 0; x < 2; x++) roundRect(g, x * 7 - 7, -ROAD + y * 7.75, 7, 7.75, 0, (x + y) % 2 ? '#fff' : '#20242c');
      g.restore();
      for (const [x, y] of marks) circle(g, x, y, 3, '#2d313a50');
      for (let i = 3; i >= 0; i--) car(g, s.cars[i], PAINT[i]);
      const mine = s.cars[0];
      shape(g, '#fff', [mine.x - 6, mine.y - 26], [mine.x + 6, mine.y - 26], [mine.x, mine.y - 17]);
      if (s.wait > 0) for (let i = 0; i < 3; i++) circle(g, WIDTH / 2 - 44 + i * 44, HEIGHT / 2, 17, s.wait < 2.4 - i * 0.8 ? '#ff4338' : '#2d313a');
      else if (s.time < 0.8) for (let i = 0; i < 3; i++) circle(g, WIDTH / 2 - 44 + i * 44, HEIGHT / 2, 17, '#4ade5f');
    },
    pointer(kind, x) {
      if (kind === 'up') target = 0;
      else if (kind === 'down' || target) target = x < WIDTH / 2 ? -1 : 1;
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
  shell.select('difficulty', NAMES.map((value) => ({ value, text: t(value) })), track, (value) => {
    track = value as TrackName;
    game.start();
  });
  game.intro();
};
export { css };
export default main;
