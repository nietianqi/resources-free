import { formatTime, h, type GameMain } from '@gp/game-sdk';
import { create, dig, toggleFlag, type Field } from './logic.ts';
import css from './style.css?inline';

const LEVELS = { easy: [9, 9, 10], medium: [12, 14, 28], hard: [16, 16, 48] } as const;
type Level = keyof typeof LEVELS;
const INK = ['', '#1f5fd0', '#2c7a3f', '#c4202f', '#5b2a86', '#8a4b08', '#0b7285', '#17252d', '#555'];
const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v18" stroke="#17252d" stroke-width="3" stroke-linecap="round"/><path d="M8 3l11 5-11 5z" fill="#ff4d3d"/></svg>';
const MINE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19" stroke="#17252d" stroke-width="2.4"/><circle cx="12" cy="12" r="6.5" fill="#17252d"/><circle cx="10" cy="10" r="1.8" fill="#fff"/></svg>';

const main: GameMain = (shell) => {
  const { t, client } = shell;
  let level: Level = 'easy';
  let field: Field;
  let cells: HTMLButtonElement[] = [];
  let seconds = 0;
  let flagging = false;
  let held = false;
  const board = h('div', { class: 'field' });
  shell.stage.append(board);

  const showTime = () => shell.stat('time', formatTime(seconds));
  const render = () => {
    shell.stat('mines', field.mines - field.flag.filter(Boolean).length);
    showTime();
    const best = client.bests[level];
    shell.stat('best', best === undefined ? '–' : formatTime(best));
    cells.forEach((cell, i) => {
      const reveal = field.open[i] || (field.state === 'lost' && field.mine[i]);
      cell.className = field.open[i] ? (field.mine[i] ? 'open boom' : 'open') : '';
      const n = field.near[i];
      if (field.flag[i]) cell.innerHTML = FLAG;
      else if (reveal && field.mine[i]) cell.innerHTML = MINE;
      else {
        cell.textContent = field.open[i] && n ? String(n) : '';
        cell.style.color = INK[n];
      }
      const status = field.flag[i] ? t('flag') : field.open[i] ? String(n) : '?';
      cell.setAttribute('aria-label', `${Math.floor(i / field.width) + 1}-${(i % field.width) + 1}: ${status}`);
    });
  };
  const act = (i: number, asFlag: boolean) => {
    if (shell.blocked || field.state === 'won' || field.state === 'lost') return;
    if (asFlag && !field.open[i]) toggleFlag(field, i);
    else dig(field, i, Math.random);
    const state = field.state as Field['state'];
    shell.sound(asFlag ? 'move' : 'tap');
    render();
    if (state === 'lost') {
      shell.sound('lose');
      client.over(false, level);
      setTimeout(() => shell.show({ title: t('lose'), actions: [{ label: 'again', run: start }] }), 900);
    } else if (state === 'won') {
      const isBest = client.submitScore(seconds, level);
      client.over(true, level);
      shell.sound('win');
      render();
      shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(seconds)}`, actions: [{ label: 'again', run: start }] });
    }
  };
  const start = () => {
    shell.hide();
    const [width, height, mines] = LEVELS[level];
    field = create(width, height, mines);
    seconds = 0;
    board.style.cssText = `--w:${width};--h:${height}`;
    cells = field.mine.map((_, i) => {
      const cell = h('button', { type: 'button', tabindex: i ? -1 : 0 });
      let timer = 0;
      cell.addEventListener('pointerdown', (event) => {
        held = false;
        if (event.pointerType === 'mouse') return;
        timer = window.setTimeout(() => {
          held = true;
          act(i, true);
          navigator.vibrate?.(20);
        }, 380);
      });
      for (const name of ['pointerup', 'pointerleave', 'pointercancel']) cell.addEventListener(name, () => clearTimeout(timer));
      cell.addEventListener('click', () => {
        if (!held) act(i, flagging);
        held = false;
      });
      cell.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        if ((event as PointerEvent).pointerType !== 'touch') act(i, true);
      });
      return cell;
    });
    board.replaceChildren(...cells);
    client.start();
    render();
  };

  board.addEventListener('keydown', (event) => {
    const i = cells.indexOf(event.target as HTMLButtonElement);
    if (i < 0) return;
    const step = { ArrowUp: -field.width, ArrowDown: field.width, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step) {
      event.preventDefault();
      const next = cells[i + step];
      if (!next) return;
      cells[i].tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
    } else if (event.key === 'f') act(i, true);
  });
  const mode = h('button', { type: 'button', class: 'gp-tool', 'aria-pressed': 'false' }, t('flag'));
  mode.addEventListener('click', () => {
    flagging = !flagging;
    mode.setAttribute('aria-pressed', String(flagging));
  });
  shell.tools.append(mode);
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', (Object.keys(LEVELS) as Level[]).map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    start();
  });
  setInterval(() => {
    if (field.state !== 'playing' || document.hidden) return;
    seconds++;
    showTime();
  }, 1000);
  start();
};
export { css };
export default main;
