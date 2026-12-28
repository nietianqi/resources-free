import { h, localized, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { bonus, CELL, centre, COLUMNS, create, HEIGHT, LANE, LEFT, place, ROWS, step, toyAt, TOYS, WAVES, WIDTH, type Foe, type Level, type State, type ToyKind } from './logic.ts';
import css from './style.css?inline';

const KINDS: ToyKind[] = ['box', 'popper', 'wall', 'chill', 'boom'];
const WORDS = {
  en: { stars: 'Stars', box: 'Music box', popper: 'Popper', wall: 'Block wall', chill: 'Snow popper', boom: 'Party cracker' },
  zh: { stars: '星星', box: '音乐盒', popper: '弹珠炮', wall: '积木墙', chill: '雪球炮', boom: '彩炮' },
  ja: { stars: '星', box: 'オルゴール', popper: 'ポッパー', wall: '積み木の壁', chill: '雪玉ポッパー', boom: 'クラッカー' },
  es: { stars: 'Estrellas', box: 'Caja de música', popper: 'Lanzador', wall: 'Muro de bloques', chill: 'Lanzanieves', boom: 'Petardo' },
  pt: { stars: 'Estrelas', box: 'Caixa de música', popper: 'Lançador', wall: 'Muro de blocos', chill: 'Lança-neve', boom: 'Estalinho' },
};

const main: GameMain = (shell) => {
  const { t } = shell;
  const words = localized(shell.client.locale, WORDS);
  let level: Level = 'easy';
  let s: State = create(level);
  let kind: ToyKind = 'box';
  let hover: [number, number] | null = null;
  const stats = () => {
    shell.stat('stars', s.stars, words.stars);
    shell.stat('wave', `${s.wave}/${WAVES}`);
    shell.stat('score', s.score);
    KINDS.forEach((k, i) => {
      buttons[i].setAttribute('aria-pressed', String(k === kind));
      buttons[i].classList.toggle('poor', s.stars < TOYS[k].cost || s.waits[k] > 0);
      buttons[i].style.setProperty('--wait', `${(100 * s.waits[k]) / TOYS[k].wait}%`);
    });
  };
  const middle = (row: number) => (row + 0.5) * LANE;
  const toy = (g: CanvasRenderingContext2D, k: ToyKind, x: number, y: number, time: number, hurt = 0) => {
    g.save();
    g.translate(x, y);
    if (k !== 'boom') roundRect(g, -18, 16, 36, 7, 4, '#00000025');
    if (k === 'box') {
      roundRect(g, -17, -10, 34, 29, 5, '#8c5bd0');
      roundRect(g, -17, -3, 34, 5, 0, '#ffd75f');
      roundRect(g, -19, -15, 38, 8, 3, '#a678e6');
      circle(g, 0, -22 + Math.sin(time * 5) * 2, 7, '#ffd1a3');
      shape(g, '#f0598c', [-8, -14], [8, -14], [0, -26]);
    } else if (k === 'popper' || k === 'chill') {
      const main_ = k === 'popper' ? '#2f9fe0' : '#8ddcf5';
      roundRect(g, -13, 2, 24, 18, 5, k === 'popper' ? '#e9503f' : '#5577c9');
      circle(g, -2, -6, 14, main_);
      roundRect(g, 2, -12, 19, 12, 4, main_);
      roundRect(g, 17, -14, 5, 16, 2, '#22405c');
      circle(g, -4, -9, 3, '#17293b');
      if (k === 'chill') for (const a of [0, 1, 2]) roundRect(g, -8 + a * 5, -22 + (a % 2) * 2, 4, 7, 2, '#fff');
    } else if (k === 'wall') {
      for (const [bx, by, colour] of [[-17, 2, '#ef7d22'], [1, 2, '#45b97a'], [-8, -15, '#3f7fe8']] as const) {
        roundRect(g, bx, by, 17, 17, 3, colour);
        circle(g, bx + 8.5, by + 8.5, 4, '#ffffff70');
      }
      roundRect(g, -8, -30, 17, 15, 3, '#e8b820');
      if (hurt > 0.45) shape(g, '#3a2a1a', [-10, -10], [-3, -4], [-8, 4], [-1, 12], [-4, 2], [1, -5]);
      if (hurt > 0.75) shape(g, '#3a2a1a', [10, -4], [5, 4], [11, 10], [7, 18], [14, 9], [9, 3]);
    } else {
      const k_ = 1 + Math.sin(time * 30) * 0.06;
      g.scale(k_, k_);
      roundRect(g, -15, -9, 30, 20, 9, '#e63946');
      for (const side of [-1, 1]) shape(g, '#ffd75f', [side * 14, 1], [side * 25, -9], [side * 25, 11]);
      circle(g, 0, 1, 6, '#ffd75f');
    }
    g.restore();
  };
  const foe = (g: CanvasRenderingContext2D, f: Foe, time: number) => {
    const r = f.kind === 'giant' ? 26 : f.kind === 'runner' ? 13 : 17;
    const y = middle(f.row) + 16 - r + Math.abs(Math.sin(time * (f.kind === 'runner' ? 12 : 5) + f.row)) * -4;
    const colour = f.slow ? '#8fb3d9' : { fluff: '#9b8f86', runner: '#c17f9b', helmet: '#8b8a94', giant: '#6d6275' }[f.kind];
    roundRect(g, f.x - r * 0.9, middle(f.row) + 15, r * 1.8, 8, 4, '#00000025');
    for (let i = 0; i < 9; i++) circle(g, f.x + Math.cos(i * 0.7) * r * 0.72, y + Math.sin(i * 0.7) * r * 0.72, r * 0.42, colour);
    circle(g, f.x, y, r * 0.8, colour);
    for (const dx of [-0.5, 0.05]) {
      circle(g, f.x + dx * r, y - r * 0.15, r * 0.24, '#fff');
      circle(g, f.x + dx * r - 2, y - r * 0.12, r * 0.11, '#241a20');
    }
    roundRect(g, f.x - r * 0.55, y + r * 0.28, r * 0.7, f.biting ? 6 : 3, 2, '#3b2630');
    if (f.kind === 'helmet' && f.hp > f.full * 0.45) {
      shape(g, '#d8a32c', [f.x - 17, y - 8], [f.x - 12, y - 24], [f.x + 12, y - 24], [f.x + 17, y - 8]);
      roundRect(g, f.x - 21, y - 11, 42, 5, 2, '#b98516');
    }
    if (f.hp < f.full) {
      roundRect(g, f.x - 15, y - r - 13, 30, 5, 2, '#2b1a2e');
      roundRect(g, f.x - 14, y - r - 12, 28 * Math.max(0.04, f.hp / f.full), 3, 1, '#7ee07a');
    }
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create(level);
      kind = 'box';
      stats();
    },
    update(dt) {
      const event = step(s, dt, Math.random);
      if (event === 'kill') shell.sound('tap');
      if (event === 'boom' || event === 'marble') shell.sound('hit');
      if (event === 'wave') shell.sound('bonus');
      if (event && event !== 'shot') stats();
      else if (Object.values(s.waits).some(Boolean)) stats();
      if (event !== 'won' && event !== 'lost') return;
      const total = s.score + (event === 'won' ? bonus(s) : 0);
      game.end(total, { won: event === 'won', mode: level, detail: `${t('wave')}: ${s.wave}/${WAVES} · ${t('score')}: ${total}` });
    },
    draw(g, time) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 0, '#c98f5a');
      for (let row = 0; row < ROWS; row++) for (let c = 0; c < COLUMNS; c++) roundRect(g, LEFT + c * CELL + 1, row * LANE + 1, CELL - 2, LANE - 2, 5, (row + c) % 2 ? '#f2d8a8' : '#ebcb94');
      s.marbles.forEach((marble, row) => {
        if (marble === 'gone') return;
        const x = marble === 'ready' ? 19 : marble;
        circle(g, x + 1, middle(row) + 4, 15, '#00000030');
        circle(g, x, middle(row), 15, '#2fb8a8');
        circle(g, x - 4, middle(row) - 5, 5, '#c9fff6');
      });
      if (hover && s.stars >= TOYS[kind].cost && !s.waits[kind] && !toyAt(s, ...hover)) {
        g.globalAlpha = 0.5;
        toy(g, kind, centre(hover[1]), middle(hover[0]), 0);
        g.globalAlpha = 1;
      }
      for (const item of s.toys) toy(g, item.kind, centre(item.column), middle(item.row), time, 1 - item.hp / TOYS[item.kind].hp);
      for (const f of s.foes) foe(g, f, time);
      for (const shot of s.shots) {
        circle(g, shot.x, middle(shot.row) - 6, 6, shot.chill ? '#fff' : '#e9503f');
        if (shot.chill) circle(g, shot.x, middle(shot.row) - 6, 4, '#a9e4fa');
      }
      for (const blast of s.blasts) {
        g.globalAlpha = 1 - blast.age / 0.4;
        for (let i = 0; i < 26; i++) circle(g, blast.x + Math.cos(i * 2.4) * (20 + blast.age * 190) * ((i % 4) / 4 + 0.3), middle(blast.row) + Math.sin(i * 2.4) * (20 + blast.age * 240) * ((i % 4) / 4 + 0.3), 6, ['#ffd75f', '#f0598c', '#2f9fe0', '#45b97a'][i % 4]);
        g.globalAlpha = 1;
      }
    },
    pointer(what, x, y) {
      const cell: [number, number] = [Math.floor(y / LANE), Math.floor((x - LEFT) / CELL)];
      const inside = cell[0] >= 0 && cell[0] < ROWS && cell[1] >= 0 && cell[1] < COLUMNS;
      hover = what !== 'up' && inside ? cell : null;
      if (what === 'up' && inside) shell.sound(place(s, kind, ...cell) ? 'move' : 'bad');
      if (what === 'up') stats();
    },
    key(code, down) {
      const i = Number(/^Digit([1-5])$/.exec(code)?.[1]) - 1;
      if (Number.isNaN(i)) return false;
      if (down) pick(KINDS[i]);
      return true;
    },
  });
  const pick = (value: ToyKind) => {
    kind = value;
    stats();
  };
  const buttons = KINDS.map((k) => {
    const icon = h('canvas', { width: 96, height: 96, 'aria-hidden': 'true' });
    const g = icon.getContext('2d')!;
    g.setTransform(1.8, 0, 0, 1.8, 48, 54);
    toy(g, k, 0, 0, 0);
    const button = h('button', { type: 'button', class: 'gp-tool toy', title: words[k], 'aria-label': `${words[k]} ${TOYS[k].cost}`, onclick: () => pick(k) }, icon, h('b', {}, String(TOYS[k].cost)));
    return button;
  });
  shell.tools.append(...buttons);
  shell.select('difficulty', [{ value: 'easy', text: t('easy') }, { value: 'hard', text: t('hard') }], level, (value) => {
    level = value as Level;
    game.start();
  });
  stats();
  game.intro();
};
export { css };
export default main;
