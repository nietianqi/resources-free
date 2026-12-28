import { h, localized, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { canAt, create, ground, METRE, metres, scoreOf, step, TANK, WHEEL, wheels, type State } from './logic.ts';
import css from './style.css?inline';

const WIDTH = 480;
const HEIGHT = 440;
const WORDS = {
  en: { gas: 'Gas', fuel: 'Fuel', empty: 'Out of fuel' }, zh: { gas: '油门', fuel: '燃油', empty: '燃油耗尽' }, ja: { gas: 'アクセル', fuel: '燃料', empty: '燃料切れ' },
  es: { gas: 'Acelerar', fuel: 'Gasolina', empty: 'Sin gasolina' }, pt: { gas: 'Acelerar', fuel: 'Gasolina', empty: 'Sem gasolina' },
};

const main: GameMain = (shell) => {
  const { t } = shell;
  const words = localized(shell.client.locale, WORDS);
  let s: State = create();
  let view = { x: 0, y: 0 };
  let ticks = 0;
  let pressed = false;
  const held = new Set<string>();
  const stats = () => {
    shell.stat('score', scoreOf(s));
    shell.stat('fuel', `${Math.ceil(s.fuel)}%`, words.fuel);
    shell.stat('best', Math.max(scoreOf(s), shell.client.bests.classic ?? 0));
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      view = { x: s.x - 150, y: s.y - 260 };
      held.clear();
      stats();
    },
    update(dt) {
      const event = step(s, dt, Number(held.has('gas')) - Number(held.has('brake')));
      view.x += (s.x + s.vx * 0.22 - 170 - view.x) * Math.min(1, dt * 6);
      view.y += (s.y - 255 - view.y) * Math.min(1, dt * 5);
      if (event === 'can') shell.sound('score');
      if (event === 'flip') shell.sound('bonus');
      if (++ticks % 12 === 0 || event) stats();
      if (event === 'crash' || event === 'empty') game.end(scoreOf(s), { detail: `${event === 'empty' ? `${words.empty} · ` : ''}${metres(s)} m · ${t('score')}: ${scoreOf(s)}` });
    },
    draw(g) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, '#aee1f0');
      circle(g, 390, 80, 36, '#ffe58a');
      for (const [depth, colour, lift] of [[0.12, '#8ccbd1', 210], [0.3, '#6fb5a5', 270]] as const) {
        g.fillStyle = colour;
        g.beginPath();
        g.moveTo(0, HEIGHT);
        for (let x = 0; x <= WIDTH; x += 12) {
          const w = x + view.x * depth;
          g.lineTo(x, lift - Math.sin(w / 90) * 32 - Math.sin(w / 37) * 9);
        }
        g.lineTo(WIDTH, HEIGHT);
        g.fill();
      }
      g.save();
      g.translate(-view.x, -view.y);
      const from = Math.floor(view.x / 8) * 8;
      const ridge = (drop: number, colour: string) => {
        g.fillStyle = colour;
        g.beginPath();
        g.moveTo(from, view.y + HEIGHT + 300);
        for (let x = from; x <= view.x + WIDTH + 16; x += 8) g.lineTo(x, ground(x) + drop);
        g.lineTo(view.x + WIDTH + 16, view.y + HEIGHT + 300);
        g.fill();
      };
      ridge(0, '#4f9d45');
      ridge(13, '#9a6b3f');
      ridge(52, '#855a34');
      for (let m = Math.ceil(view.x / 1000) * 1000; m < view.x + WIDTH; m += 1000) {
        const y = ground(m + 80);
        roundRect(g, m + 78, y - 46, 5, 46, 1, '#75512f');
        roundRect(g, m + 56, y - 62, 50, 24, 4, '#f4ead2');
        g.fillStyle = '#3a2a1a';
        g.font = '700 14px system-ui';
        g.textAlign = 'center';
        g.fillText(String(m / METRE), m + 81, y - 45);
      }
      const can = canAt(s.cans);
      roundRect(g, can - 13, ground(can) - 42, 26, 32, 5, '#e5383b');
      roundRect(g, can - 5, ground(can) - 49, 15, 9, 3, '#a51f26');
      shape(g, '#fff', [can, ground(can) - 36], [can - 6, ground(can) - 24], [can, ground(can) - 17], [can + 6, ground(can) - 24]);
      g.save();
      g.translate(s.x, s.y);
      g.rotate(s.a);
      circle(g, -4, -29, 9, '#ffd1a3');
      shape(g, '#2c5fb8', [-14, -31], [6, -31], [4, -39], [-10, -40]);
      roundRect(g, -13, -21, 18, 20, 5, '#2c5fb8');
      shape(g, '#ef7d22', [-42, -10], [14, -10], [22, -8], [42, -4], [42, 9], [-42, 9]);
      shape(g, '#cfeefb', [10, -10], [14, -27], [18, -27], [22, -9]);
      roundRect(g, -42, 3, 84, 7, 3, '#3a3f4b');
      g.restore();
      for (const w of wheels(s)) {
        circle(g, w.x, w.y, WHEEL, '#22252d');
        circle(g, w.x, w.y, 6, '#d5dae2');
        g.strokeStyle = '#7b8494';
        g.lineWidth = 2;
        g.beginPath();
        for (const a of [s.spin, s.spin + Math.PI / 2]) {
          g.moveTo(w.x - Math.cos(a) * 6, w.y - Math.sin(a) * 6);
          g.lineTo(w.x + Math.cos(a) * 6, w.y + Math.sin(a) * 6);
        }
        g.stroke();
      }
      g.restore();
      roundRect(g, 14, 14, 134, 16, 8, '#00000040');
      roundRect(g, 16, 16, Math.max(6, (130 * s.fuel) / TANK), 12, 6, s.fuel < 25 ? '#ff4d3d' : '#ffc933');
    },
    pointer(kind, x) {
      held.delete('gas');
      held.delete('brake');
      if (kind !== 'up' && (kind === 'down' || pressed)) held.add(x > WIDTH / 2 ? 'gas' : 'brake');
      pressed = kind === 'down' || (kind === 'move' && pressed);
    },
    key(code, down) {
      const name = ({ ArrowRight: 'gas', KeyD: 'gas', ArrowUp: 'gas', KeyW: 'gas', ArrowLeft: 'brake', KeyA: 'brake', ArrowDown: 'brake', KeyS: 'brake' } as Record<string, string>)[code];
      if (!name) return code === 'Space';
      if (down) held.add(name);
      else held.delete(name);
      return true;
    },
  });
  for (const [name, label] of [['brake', t('brake')], ['gas', words.gas]]) {
    const pedal = h('button', { type: 'button', class: 'gp-tool pedal' }, label);
    pedal.addEventListener('pointerdown', () => held.add(name));
    for (const event of ['pointerup', 'pointercancel', 'pointerleave']) pedal.addEventListener(event, () => held.delete(name));
    pedal.addEventListener('contextmenu', (event) => event.preventDefault());
    shell.tools.append(pedal);
  }
  game.intro();
};
export { css };
export default main;
