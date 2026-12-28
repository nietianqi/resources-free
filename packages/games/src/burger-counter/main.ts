import { localized, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { add, create, known, LAYERS, SEATS, serve, step, type Layer, type State } from './logic.ts';
import css from './style.css?inline';

const WIDTH = 440;
const HEIGHT = 520;
const SEAT = WIDTH / SEATS;
const BIN = { top: 392, w: WIDTH / 4, h: 64 };
const WORDS = {
  en: { served: 'Served', serve: 'Serve', bin: 'Clear', patty: 'Patty', cheese: 'Cheese', salad: 'Lettuce', tomato: 'Tomato', onion: 'Onion', egg: 'Egg' },
  zh: { served: '已上餐', serve: '上餐', bin: '清空', patty: '肉饼', cheese: '芝士', salad: '生菜', tomato: '番茄', onion: '洋葱', egg: '煎蛋' },
  ja: { served: '提供数', serve: '渡す', bin: '捨てる', patty: 'パティ', cheese: 'チーズ', salad: 'レタス', tomato: 'トマト', onion: 'オニオン', egg: '目玉焼き' },
  es: { served: 'Servidas', serve: 'Servir', bin: 'Tirar', patty: 'Carne', cheese: 'Queso', salad: 'Lechuga', tomato: 'Tomate', onion: 'Cebolla', egg: 'Huevo' },
  pt: { served: 'Servidos', serve: 'Servir', bin: 'Limpar', patty: 'Carne', cheese: 'Queijo', salad: 'Alface', tomato: 'Tomate', onion: 'Cebola', egg: 'Ovo' },
};
const SKIN = ['#ffd9b0', '#e8b48a', '#c98d5f', '#8d5b3a', '#f6cfa6', '#a9714a'];
const HAIR = ['#3a2618', '#d9a441', '#1b1b22', '#26262e', '#b5472f', '#5a3a22'];
const COAT = ['#3f7fe8', '#e0559a', '#31a88a', '#ef8d22', '#8f5bd6', '#d1495b'];

const main: GameMain = (shell) => {
  const { t } = shell;
  const words = localized(shell.client.locale, WORDS);
  let s: State = create();
  let notes: { x: number; text: string; age: number }[] = [];
  let shake = 0;
  let pressed = -1;
  const stats = () => {
    shell.stat('score', s.score);
    shell.stat('served', s.served, words.served);
    shell.stat('lives', '♥'.repeat(Math.max(0, s.lives)) || '0');
  };
  /** One layer of a burger, w wide, with its middle at x and its lower edge at y. */
  const layer = (g: CanvasRenderingContext2D, kind: Layer | 'base' | 'top', x: number, y: number, w: number) => {
    const u = w / 100;
    const l = x - w / 2;
    if (kind === 'base') roundRect(g, l, y - 15 * u, w, 15 * u, 6 * u, '#d98e3f');
    if (kind === 'top') {
      g.fillStyle = '#e39a48';
      g.beginPath();
      g.ellipse(x, y, w / 2, 32 * u, 0, Math.PI, 0);
      g.fill();
      for (const [dx, dy] of [[-26, -16], [-8, -24], [12, -22], [28, -13], [2, -12]]) circle(g, x + dx * u, y + dy * u, 2.2 * u, '#fbe7bd');
    }
    if (kind === 'patty') roundRect(g, l - 2 * u, y - 14 * u, w + 4 * u, 14 * u, 7 * u, '#6b3a1f');
    if (kind === 'cheese') {
      roundRect(g, l - 2 * u, y - 6 * u, w + 4 * u, 6 * u, 1, '#ffc933');
      shape(g, '#ffc933', [x - 30 * u, y - 1], [x + 4 * u, y - 1], [x - 13 * u, y + 9 * u]);
    }
    if (kind === 'salad') for (let i = 0; i < 7; i++) circle(g, l + (3 + i * 15.7) * u, y - 5 * u, 8.5 * u, i % 2 ? '#7ac74f' : '#5fb23a');
    if (kind === 'tomato') for (const dx of [-26, 26]) {
      roundRect(g, x + dx * u - 25 * u, y - 9 * u, 50 * u, 9 * u, 4 * u, '#d9342b');
      roundRect(g, x + dx * u - 19 * u, y - 6 * u, 38 * u, 3 * u, 1, '#f58a7e');
    }
    if (kind === 'onion') for (const dx of [-32, 0, 32]) {
      roundRect(g, x + dx * u - 16 * u, y - 8 * u, 32 * u, 8 * u, 4 * u, '#a24fa0');
      roundRect(g, x + dx * u - 12 * u, y - 5.5 * u, 24 * u, 3.5 * u, 2 * u, '#f4dff4');
    }
    if (kind === 'egg') {
      roundRect(g, l, y - 7 * u, w, 7 * u, 4 * u, '#fff');
      g.fillStyle = '#ffb300';
      g.beginPath();
      g.ellipse(x, y - 6 * u, 17 * u, 7 * u, 0, Math.PI, 0);
      g.fill();
    }
  };
  const thick: Record<Layer, number> = { patty: 13, cheese: 7, salad: 11, tomato: 9, onion: 8, egg: 10 };
  const burger = (g: CanvasRenderingContext2D, list: Layer[], x: number, y: number, w: number, top: boolean) => {
    const u = w / 100;
    layer(g, 'base', x, y, w);
    y -= 14 * u;
    for (const kind of list) {
      layer(g, kind, x, y, w);
      y -= thick[kind] * u;
    }
    if (top) layer(g, 'top', x, y + 1, w);
  };
  const act = (i: number) => {
    if (i < LAYERS.length) return shell.sound(add(s, LAYERS[i]) ? 'tap' : 'bad');
    if (i === 6) {
      shell.sound(s.stack.length ? 'move' : 'bad');
      s.stack = [];
      return;
    }
    const done = serve(s);
    if (done) notes.push({ x: (done.seat + 0.5) * SEAT, text: `+${done.pay}`, age: 0 });
    else shake = 0.4;
    shell.sound(done ? 'score' : 'bad');
    stats();
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      notes = [];
      shake = 0;
      stats();
    },
    update(dt) {
      const event = step(s, dt, Math.random);
      for (const note of notes) note.age += dt;
      notes = notes.filter((note) => note.age < 1);
      shake = Math.max(0, shake - dt);
      if (event === 'left' || event === 'lost') shell.sound('bad');
      if (event) stats();
      if (event === 'lost') game.end(s.score, { detail: `${words.served}: ${s.served} · ${t('score')}: ${s.score}` });
    },
    draw(g, time) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, '#fbe3c0');
      for (let i = 0; i < 11; i++) roundRect(g, i * 40, 0, 40, 26, 0, i % 2 ? '#fff' : '#d1495b');
      for (let i = 0; i < 11; i++) circle(g, i * 40 + 20, 26, 20, i % 2 ? '#fff' : '#d1495b');
      s.seats.forEach((guest, i) => {
        if (!guest) return;
        const x = (i + 0.5) * SEAT;
        const bounce = guest.happy ? Math.abs(Math.sin(time * 14)) * 8 : 0;
        const share = Math.max(0, guest.patience / guest.full);
        roundRect(g, x - 68, 52, 136, 112, 12, '#fffdf8');
        shape(g, '#fffdf8', [x - 9, 162], [x + 9, 162], [x, 176]);
        burger(g, guest.order, x, 151, 78, true);
        roundRect(g, x - 58, 60, 116, 9, 4, '#0000001c');
        roundRect(g, x - 58, 60, Math.max(8, 116 * share), 9, 4, share > 0.5 ? '#45b97a' : share > 0.25 ? '#f0a03a' : '#e5383b');
        roundRect(g, x - 30, 230 - bounce, 60, 60, 18, COAT[guest.look]);
        circle(g, x, 208 - bounce, 25, SKIN[guest.look]);
        g.fillStyle = HAIR[guest.look];
        g.beginPath();
        g.arc(x, 204 - bounce, 26, Math.PI, 0);
        g.fill();
        for (const side of [-1, 1]) circle(g, x + side * 9, 209 - bounce, 3, '#221a18');
        g.strokeStyle = '#7a2f25';
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        if (guest.happy || share > 0.5) g.arc(x, 214 - bounce, 8, 0.3, Math.PI - 0.3);
        else if (share > 0.25) {
          g.moveTo(x - 6, 221);
          g.lineTo(x + 6, 221);
        } else g.arc(x, 227, 8, Math.PI + 0.4, -0.4);
        g.stroke();
      });
      roundRect(g, 0, 262, WIDTH, HEIGHT, 0, '#9b6238');
      roundRect(g, 0, 262, WIDTH, 12, 0, '#b8794a');
      const wobble = shake ? Math.sin(shake * 60) * 6 : 0;
      roundRect(g, WIDTH / 2 - 92, 366, 184, 14, 7, '#e9edf2');
      burger(g, s.stack, WIDTH / 2 + wobble, 368, 112, false);
      if (s.stack.length) {
        g.globalAlpha = 0.35;
        layer(g, 'top', WIDTH / 2 + wobble, 296, 90);
        g.globalAlpha = 1;
      }
      g.textAlign = 'center';
      for (let i = 0; i < 8; i++) {
        const [x, y] = [(i % 4) * BIN.w, BIN.top + Math.floor(i / 4) * BIN.h];
        const shut = i < 6 && i >= known(s.served);
        roundRect(g, x + 4, y + 3 + (pressed === i ? 2 : 0), BIN.w - 8, BIN.h - 6, 10, i === 7 ? '#2f7d4a' : i === 6 ? '#8b3a34' : shut ? '#8a5a38' : '#fff6e6');
        g.fillStyle = i > 5 ? '#fff' : shut ? '#c9a07c' : '#4a2c17';
        g.font = `700 ${i > 5 ? 17 : 12.5}px system-ui`;
        const name = i === 7 ? words.serve : i === 6 ? words.bin : words[LAYERS[i]];
        g.fillText(shut ? '···' : name, x + BIN.w / 2, y + (i > 5 ? 38 : 52) + (pressed === i ? 2 : 0), BIN.w - 14);
        if (i < 6 && !shut) layer(g, LAYERS[i], x + BIN.w / 2, y + 32, 74);
      }
      for (const note of notes) {
        g.globalAlpha = 1 - note.age;
        g.fillStyle = '#1f7a45';
        g.font = '800 26px system-ui';
        g.fillText(note.text, note.x, 190 - note.age * 40);
        g.globalAlpha = 1;
      }
    },
    pointer(kind, x, y) {
      if (kind === 'up') pressed = -1;
      if (kind !== 'down' || y < BIN.top) return;
      pressed = Math.min(3, Math.floor(x / BIN.w)) + 4 * Math.min(1, Math.floor((y - BIN.top) / BIN.h));
      act(pressed);
    },
    key(code, down) {
      const i = ({ Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Backspace: 6, Space: 7 } as Record<string, number>)[code];
      if (i === undefined) return false;
      pressed = down ? i : -1;
      if (down) act(i);
      return true;
    },
  });
  game.intro();
};
export { css };
export default main;
