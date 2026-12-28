import { h, localized, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect, shape } from '../canvas-stage.ts';
import { along, build, callWave, COLUMNS, create, isQuiet, pathCells, ROWS, sell, stats, step, TOWERS, upgrade, upgradeCost, WAVES, worth, type MapName, type State, type Tower, type TowerKind } from './logic.ts';
import css from './style.css?inline';

const CELL = 44;
const WIDTH = COLUMNS * CELL;
const HEIGHT = ROWS * CELL;
const KINDS: TowerKind[] = ['bolt', 'cannon', 'frost'];
const COLOUR: Record<TowerKind, string> = { bolt: '#ffc933', cannon: '#ff7a4d', frost: '#6fd6ff' };
const NAMES = {
  en: { bolt: 'Bolt tower', cannon: 'Cannon tower', frost: 'Frost tower' },
  zh: { bolt: '箭塔', cannon: '炮塔', frost: '冰塔' },
  ja: { bolt: 'ボルトの塔', cannon: '大砲の塔', frost: '氷の塔' },
  es: { bolt: 'Torre de rayos', cannon: 'Torre de cañón', frost: 'Torre de hielo' },
  pt: { bolt: 'Torre de raio', cannon: 'Torre de canhão', frost: 'Torre de gelo' },
};
const SIGNS: Record<TowerKind, string> = { bolt: 'ϟ', cannon: '●', frost: '❄' };

const main: GameMain = (shell) => {
  const { t } = shell;
  const names = localized(shell.client.locale, NAMES);
  let map: MapName = 'easy';
  let s: State = create(map);
  let path = pathCells(map);
  let kind: TowerKind = 'bolt';
  let chosen: Tower | null = null;
  let hover = -1;
  let fast = false;

  const middle = (n: number) => (n + 0.5) * CELL;
  const refresh = () => {
    shell.stat('wave', `${s.wave}/${WAVES}`);
    shell.stat('gold', s.gold);
    shell.stat('lives', s.lives);
    shell.stat('score', s.score);
    towers.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(!chosen && kind === KINDS[i]));
      button.classList.toggle('poor', s.gold < TOWERS[KINDS[i]].cost);
    });
    const cost = chosen && upgradeCost(chosen);
    more.hidden = less.hidden = !chosen;
    if (chosen) {
      more.textContent = cost ? `${t('upgrade')} ${cost}` : `${t('level')} ${chosen.level}`;
      more.disabled = !cost || s.gold < cost;
      less.textContent = `${t('sell')} ${worth(chosen)}`;
    }
    wave.disabled = !isQuiet(s) || !game?.playing;
  };
  const press = (x: number, y: number) => {
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    const tower = s.towers.find((other) => other.x === cx && other.y === cy) ?? null;
    if (tower) chosen = tower === chosen ? null : tower;
    else if (chosen) chosen = null;
    else shell.sound(build(s, kind, cx, cy) ? 'tap' : 'bad');
    refresh();
  };
  const drawTower = (g: CanvasRenderingContext2D, tower: Pick<Tower, 'x' | 'y' | 'kind' | 'level' | 'aim'>) => {
    const x = middle(tower.x);
    const y = middle(tower.y);
    roundRect(g, x - 18, y - 16, 36, 35, 8, '#2b3350');
    roundRect(g, x - 18, y - 19, 36, 34, 8, '#5b6791');
    if (tower.kind === 'frost') {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        shape(g, COLOUR.frost, [x + Math.cos(a) * 14, y - 2 + Math.sin(a) * 14], [x + Math.cos(a + 0.5) * 5, y - 2 + Math.sin(a + 0.5) * 5], [x + Math.cos(a - 0.5) * 5, y - 2 + Math.sin(a - 0.5) * 5]);
      }
      circle(g, x, y - 2, 5, '#fff');
    } else {
      g.save();
      g.translate(x, y - 2);
      g.rotate(tower.aim);
      if (tower.kind === 'cannon') roundRect(g, 0, -6, 20, 12, 4, '#23283a');
      else for (const dy of [-6, 2]) roundRect(g, 0, dy, 19, 4, 2, '#23283a');
      circle(g, 0, 0, 10, COLOUR[tower.kind]);
      g.restore();
    }
    for (let i = 1; i < tower.level; i++) circle(g, x - 11 + i * 5.5, y + 13, 2.4, '#fff');
  };

  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create(map);
      path = pathCells(map);
      chosen = null;
      refresh();
    },
    update(dt) {
      for (let i = 0; i < (fast ? 3 : 1); i++) {
        const { outcome, kills } = step(s, dt);
        if (kills) shell.sound('tap');
        if (outcome === 'leak') shell.sound('bad');
        if (outcome === 'cleared') shell.sound('bonus');
        if (kills || outcome) refresh();
        if (outcome === 'won' || outcome === 'lost') return game.end(s.score, { won: outcome === 'won', mode: map, detail: `${t('wave')}: ${s.wave}/${WAVES} · ${t('score')}: ${s.score}` });
      }
    },
    draw(g, time) {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLUMNS; x++) {
        const road = path.has(y * COLUMNS + x);
        g.fillStyle = road ? '#d9c08a' : (x + y) % 2 ? '#5f9e6b' : '#589563';
        g.fillRect(x * CELL, y * CELL, CELL + 0.5, CELL + 0.5);
        if (road && (x * 7 + y * 3) % 4 === 0) circle(g, middle(x) + 8, middle(y) - 7, 3, '#c4a86f');
      }
      // The crystal at the end of the path.
      const end = { x: WIDTH - 16, y: middle(6) + Math.sin(time * 2) * 3 };
      shape(g, '#b06bff', [end.x, end.y - 24], [end.x - 13, end.y - 4], [end.x, end.y + 20], [end.x + 13, end.y - 4]);
      shape(g, '#e2c8ff', [end.x, end.y - 24], [end.x - 13, end.y - 4], [end.x, end.y - 4]);
      const cell = hover >= 0 && !chosen ? { x: hover % COLUMNS, y: Math.floor(hover / COLUMNS) } : null;
      const free = cell && !path.has(hover) && !s.towers.some((tower) => tower.x === cell.x && tower.y === cell.y);
      const ring = chosen ?? (free ? { ...cell, kind, level: 1 } : null);
      if (ring) {
        g.fillStyle = '#ffffff2e';
        g.strokeStyle = '#ffffffa0';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(middle(ring.x), middle(ring.y), stats(ring).range * CELL, 0, 7);
        g.fill();
        g.stroke();
      }
      if (free) {
        g.globalAlpha = 0.55;
        drawTower(g, { ...cell, kind, level: 1, aim: -0.6 });
        g.globalAlpha = 1;
      }
      for (const tower of s.towers) drawTower(g, tower);
      for (const foe of s.foes) {
        const at = along(s.map, foe.far);
        if (!at) continue;
        const x = middle(at.x);
        const y = middle(at.y) + Math.sin(foe.far * 9) * 1.5;
        const r = { scout: 9, walker: 12, brute: 17 }[foe.kind];
        circle(g, x, y + 3, r, '#00000038');
        circle(g, x, y, r, { scout: '#e8508a', walker: '#8b4bd1', brute: '#4a3a5c' }[foe.kind]);
        if (foe.kind === 'brute') for (const side of [-1, 1]) shape(g, '#e9dcc3', [x + side * 9, y - 12], [x + side * 18, y - 22], [x + side * 15, y - 7]);
        for (const side of [-1, 1]) {
          circle(g, x + side * r * 0.36, y - 2, r * 0.26, '#fff');
          circle(g, x + side * r * 0.36 + 1, y - 2, r * 0.12, '#1b1428');
        }
        if (foe.slow) {
          g.strokeStyle = '#6fd6ff';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(x, y, r + 1.5, 0, 7);
          g.stroke();
        }
        if (foe.hp < foe.full) {
          roundRect(g, x - 13, y - r - 9, 26, 5, 2, '#2b1a2e');
          roundRect(g, x - 12, y - r - 8, 24 * Math.max(0.05, foe.hp / foe.full), 3, 1, '#7ee07a');
        }
      }
      for (const flash of s.flashes) {
        g.globalAlpha = 1 - flash.age / 0.18;
        g.strokeStyle = COLOUR[flash.kind];
        g.lineWidth = flash.kind === 'bolt' ? 3 : 5;
        g.beginPath();
        g.moveTo(middle(flash.x), middle(flash.y) - 2);
        g.lineTo(middle(flash.toX), middle(flash.toY));
        g.stroke();
        if (flash.kind === 'cannon') circle(g, middle(flash.toX), middle(flash.toY), CELL * 1.1 * (0.4 + flash.age * 3), '#ff9a4d90');
        g.globalAlpha = 1;
      }
    },
    pointer(kind_, x, y) {
      hover = kind_ === 'up' ? -1 : Math.floor(y / CELL) * COLUMNS + Math.floor(x / CELL);
      if (kind_ === 'up') press(x, y);
    },
    key(code, down) {
      const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(code);
      if (i < 0 && code !== 'Space' && code !== 'KeyN') return false;
      if (down && i >= 0) pick(KINDS[i]);
      else if (down) next();
      return true;
    },
  });
  const pick = (value: TowerKind) => {
    kind = value;
    chosen = null;
    refresh();
  };
  const next = () => {
    if (game.playing && callWave(s)) shell.sound('move');
    refresh();
  };
  const tool = (label: string, run: () => void, name = '') => h('button', { type: 'button', class: `gp-tool ${name}`, onclick: run }, label);
  const towers = KINDS.map((k) => {
    const button = tool('', () => pick(k), 'tower');
    button.append(h('b', { style: `color:${COLOUR[k]}` }, SIGNS[k]), String(TOWERS[k].cost));
    button.title = names[k];
    button.setAttribute('aria-label', `${names[k]} ${TOWERS[k].cost}`);
    return button;
  });
  const more = tool('', () => {
    if (chosen && upgrade(s, chosen)) shell.sound('score');
    refresh();
  });
  const less = tool('', () => {
    if (chosen) sell(s, chosen);
    chosen = null;
    shell.sound('move');
    refresh();
  });
  const wave = tool(t('nextWave'), next, 'wave');
  const speed = tool('1×', () => {
    fast = !fast;
    speed.textContent = fast ? '3×' : '1×';
    speed.setAttribute('aria-pressed', String(fast));
  });
  speed.setAttribute('aria-label', t('speed'));
  shell.tools.append(...towers, more, less, wave, speed);
  shell.select('difficulty', [{ value: 'easy', text: t('easy') }, { value: 'hard', text: t('hard') }], map, (value) => {
    map = value as MapName;
    game.start();
    refresh();
  });
  shell.stage.addEventListener('click', refresh);
  game.intro();
};
export { css };
export default main;
