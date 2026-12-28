import { h, localized, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { along, buy, CELL, COLUMNS, create, drag, HEIGHT, LEFT, middle, priceOf, RANGE, ROWS, step, TOP, WIDTH, type State } from './logic.ts';
import css from './style.css?inline';

const WORDS = { en: { buy: 'Buy cannon' }, zh: { buy: '购买炮塔' }, ja: { buy: '大砲を買う' }, es: { buy: 'Comprar cañón' }, pt: { buy: 'Comprar canhão' } };
const PAINT = ['#8fa3b8', '#4cae6a', '#2f9fe0', '#8f5bd6', '#e6559a', '#e9503f', '#ef8d22', '#e8b820', '#25b3a3', '#4457c9', '#b03060', '#22252d'];

const main: GameMain = (shell) => {
  const { t } = shell;
  const words = localized(shell.client.locale, WORDS);
  let s: State = create();
  let held: { slot: number; x: number; y: number; moved: boolean } | null = null;
  let chosen = -1;
  const stats = () => {
    shell.stat('wave', s.wave);
    shell.stat('gold', s.gold);
    shell.stat('lives', s.lives);
    shell.stat('score', s.score);
    shop.textContent = `${words.buy} ${priceOf(s)}`;
    shop.disabled = s.gold < priceOf(s) || !s.slots.includes(0) || !game?.playing;
  };
  const slotAt = (x: number, y: number) => {
    const [c, r] = [Math.floor((x - LEFT) / CELL), Math.floor((y - TOP) / CELL)];
    return c >= 0 && c < COLUMNS && r >= 0 && r < ROWS ? r * COLUMNS + c : -1;
  };
  const cannon = (g: CanvasRenderingContext2D, x: number, y: number, level: number, aim: number, k = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    circle(g, 0, 3, 25, '#00000030');
    circle(g, 0, 0, 24, '#39424f');
    g.save();
    g.rotate(aim);
    for (const side of level % 3 === 0 ? [-9, 0, 9] : level % 3 === 2 ? [-6, 6] : [0]) roundRect(g, 4, side - 4.5, 27, 9, 3, '#1d232c');
    g.restore();
    circle(g, 0, 0, 17, PAINT[level - 1]);
    g.fillStyle = level === 8 ? '#1d232c' : '#fff';
    g.font = '800 17px system-ui';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(level), 0, 1);
    g.textBaseline = 'alphabetic';
    g.restore();
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      held = null;
      chosen = -1;
      stats();
    },
    update(dt) {
      const event = step(s, dt);
      if (event === 'kill') shell.sound('tap');
      if (event === 'leak') shell.sound('bad');
      if (event === 'wave') shell.sound('bonus');
      if (event) stats();
      if (event === 'lost') game.end(s.score, { detail: `${t('wave')} ${s.wave} · ${t('score')}: ${s.score}` });
    },
    draw(g, time) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, '#77b06a');
      for (let i = 0; i < 40; i++) circle(g, (i * i * 37 + i * 71) % WIDTH, (i * i * 53 + i * 13) % HEIGHT, 4 + (i % 3) * 2, '#6ea561');
      g.strokeStyle = '#cdb27c';
      g.lineWidth = 46;
      g.lineJoin = 'round';
      const road = () => {
        g.beginPath();
        g.moveTo(-30, 40);
        g.lineTo(WIDTH - 34, 40);
        g.lineTo(WIDTH - 34, HEIGHT - 40);
        g.lineTo(-30, HEIGHT - 40);
        g.stroke();
      };
      road();
      g.strokeStyle = '#e2cb98';
      g.lineWidth = 36;
      road();
      const over = held?.moved ? slotAt(held.x, held.y) : -1;
      s.slots.forEach((_, i) => {
        const [x, y] = middle(i);
        roundRect(g, x - CELL / 2 + 3, y - CELL / 2 + 3, CELL - 6, CELL - 6, 9, i === over ? '#f7e7bd' : i === chosen ? '#ffe08a' : '#5c9452');
      });
      const seen = held?.moved ? held.slot : chosen;
      if (seen >= 0 && s.slots[seen]) {
        const [x, y] = over >= 0 ? middle(over) : middle(seen);
        g.globalAlpha = 0.16;
        circle(g, x, y, RANGE, '#fff');
        g.globalAlpha = 1;
      }
      s.slots.forEach((level, i) => {
        if (!level || (held?.moved && held.slot === i)) return;
        if (held?.moved && s.slots[held.slot] === level) circle(g, ...middle(i), 30 + Math.sin(time * 8) * 2, '#ffffff90');
        cannon(g, ...middle(i), level, s.aims[i]);
      });
      for (const foe of s.foes) {
        const [x, y] = along(foe.far);
        const r = { ball: 13, quick: 10, boss: 22 }[foe.kind];
        const colour = { ball: '#d1495b', quick: '#f0a03a', boss: '#5a3a7e' }[foe.kind];
        circle(g, x, y + 3, r, '#00000030');
        circle(g, x, y, r, colour);
        if (foe.kind === 'boss') for (let i = 0; i < 7; i++) shape(g, colour, [x + Math.cos(i * 0.9 + time) * 30, y + Math.sin(i * 0.9 + time) * 30], [x + Math.cos(i * 0.9 + time + 0.3) * 20, y + Math.sin(i * 0.9 + time + 0.3) * 20], [x + Math.cos(i * 0.9 + time - 0.3) * 20, y + Math.sin(i * 0.9 + time - 0.3) * 20]);
        for (const side of [-1, 1]) {
          circle(g, x + side * r * 0.36, y - 2, r * 0.27, '#fff');
          circle(g, x + side * r * 0.36, y - 1, r * 0.13, '#1b1428');
        }
        if (foe.hp < foe.full) {
          roundRect(g, x - 14, y - r - 9, 28, 5, 2, '#2b1a2e');
          roundRect(g, x - 13, y - r - 8, 26 * Math.max(0.05, foe.hp / foe.full), 3, 1, '#7ee07a');
        }
      }
      for (const flash of s.flashes) {
        const k = Math.min(1, flash.age / 0.1);
        circle(g, flash.x + (flash.toX - flash.x) * k, flash.y + (flash.toY - flash.y) * k, 4 + flash.level * 0.4, PAINT[flash.level - 1]);
      }
      if (held?.moved) cannon(g, held.x, held.y - 8, s.slots[held.slot], -1.57, 1.12);
    },
    pointer(kind, x, y) {
      const slot = slotAt(x, y);
      if (kind === 'down') held = slot >= 0 && s.slots[slot] ? { slot, x, y, moved: false } : null;
      if (kind === 'down' && !held) {
        // A free place takes the chosen cannon, or a new one.
        if (slot >= 0) shell.sound(chosen >= 0 ? (drag(s, chosen, slot) ? 'move' : 'bad') : buy(s, slot) ? 'move' : 'bad');
        chosen = -1;
      }
      if (kind === 'move' && held) {
        const [mx, my] = middle(held.slot);
        held = { ...held, x, y, moved: held.moved || Math.hypot(x - mx, y - my) > 30 };
      }
      if (kind === 'up' && held) {
        const from = held.moved ? held.slot : chosen;
        const to = held.moved ? slot : held.slot;
        const done = from >= 0 && to >= 0 ? drag(s, from, to) : null;
        if (done) shell.sound(done === 'join' ? 'score' : 'move');
        chosen = !held.moved && chosen < 0 ? held.slot : -1;
        held = null;
      }
      stats();
    },
    key(code, down) {
      if (code !== 'Space' && code !== 'KeyB') return false;
      if (down) shell.sound(buy(s) ? 'move' : 'bad');
      stats();
      return true;
    },
  });
  const shop: HTMLButtonElement = h('button', { type: 'button', class: 'gp-tool shop', onclick: () => {
    shell.sound(game.playing && buy(s) ? 'move' : 'bad');
    stats();
  } });
  shell.tools.append(shop);
  shell.stage.addEventListener('click', stats);
  stats();
  game.intro();
};
export { css };
export default main;
