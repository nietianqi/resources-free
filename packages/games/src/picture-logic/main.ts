import { formatTime, h, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { clue, cluesOf, generate, isComplete, SIZES, type Clues, type Level, type Mark } from './logic.ts';
import css from './style.css?inline';

interface Save { level: Level; clues: Clues; marks: Mark[]; seconds: number }
const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const isSave = (value: unknown): value is Save => {
  const s = value as Save | null;
  const size = s ? SIZES[s.level] : 0;
  const lists = (x: unknown) => Array.isArray(x) && x.length === size && x.every((runs) => Array.isArray(runs) && runs.every(Number.isInteger));
  return !!size && Number.isFinite(s!.seconds) && lists(s!.clues?.rows) && lists(s!.clues?.columns) && Array.isArray(s!.marks) &&
    s!.marks.length === size * size && s!.marks.every((m) => m === 0 || m === 1 || m === 2);
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const make = (level: Level): Save => {
    const size = SIZES[level];
    return { level, clues: cluesOf(generate(size, Math.random), size), marks: Array(size * size).fill(0), seconds: 0 };
  };
  let state = isSave(client.save) ? client.save : make('easy');
  let cells: HTMLButtonElement[] = [];
  let heads: HTMLElement[] = [];
  let marking = false;
  let done = false;
  let stroke: Mark | null = null;
  const board = h('div', { class: 'nono' });
  shell.stage.append(board);
  const size = () => SIZES[state.level];

  const showTime = () => {
    shell.stat('time', formatTime(state.seconds));
    const best = client.bests[state.level];
    shell.stat('best', best === undefined ? '–' : formatTime(best));
  };
  const render = () => {
    const n = size();
    state.marks.forEach((mark, i) => {
      cells[i].classList.toggle('full', mark === 1);
      cells[i].classList.toggle('none', mark === 2);
      cells[i].setAttribute('aria-label', `${Math.floor(i / n) + 1}-${(i % n) + 1}: ${['–', '■', '×'][mark]}`);
    });
    for (let k = 0; k < n * 2; k++) {
      const line = Array.from({ length: n }, (_, i) => state.marks[k < n ? k * n + i : i * n + k - n] === 1);
      heads[k].classList.toggle('ok', clue(line).join() === (k < n ? state.clues.rows[k] : state.clues.columns[k - n]).join());
    }
    showTime();
  };
  const paint = (i: number) => {
    if (done || shell.blocked || stroke === null || state.marks[i] === stroke) return;
    state.marks[i] = stroke;
    shell.sound('tap');
    render();
    if (isComplete(state.marks, state.clues)) finish();
    else client.store(state);
  };
  const begin = (i: number, mark: boolean) => {
    const value: Mark = mark ? 2 : 1;
    stroke = state.marks[i] === value ? 0 : value;
    paint(i);
  };
  const finish = () => {
    done = true;
    stroke = null;
    const { level, seconds } = state;
    const isBest = client.submitScore(seconds, level);
    client.over(true, level);
    client.store(null);
    shell.sound('win');
    showTime();
    board.classList.add('done');
    setTimeout(() => done && shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(seconds)}`, actions: [{ label: 'again', run: () => start(level) }] }), 700);
  };
  const build = () => {
    const n = size();
    const depth = (lists: number[][]) => Math.max(...lists.map((runs) => runs.length));
    const across = depth(state.clues.rows);
    const down = depth(state.clues.columns);
    board.className = 'nono';
    board.style.cssText = `--n:${n};--a:${across};--d:${down}`;
    cells = state.marks.map((_, i) => h('button', { type: 'button', tabindex: i ? -1 : 0, 'data-i': i, class: `${i % n % 5 === 4 && i % n < n - 1 ? 'r' : ''} ${Math.floor(i / n) % 5 === 4 && i < n * (n - 1) ? 'b' : ''}` }));
    const rowHeads = state.clues.rows.map((runs) => h('div', { class: 'row' }, ...runs.map((v) => h('span', {}, String(v)))));
    const columnHeads = state.clues.columns.map((runs) => h('div', { class: 'col' }, ...runs.map((v) => h('span', {}, String(v)))));
    heads = [...rowHeads, ...columnHeads];
    board.replaceChildren(h('div'), ...columnHeads, ...rowHeads.flatMap((head, r) => [head, ...cells.slice(r * n, (r + 1) * n)]));
    render();
  };
  const start = (level: Level) => {
    shell.hide();
    state = make(level);
    done = false;
    client.start();
    client.store(state);
    build();
  };

  const cellAt = (event: PointerEvent) => Number((document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-i]') as HTMLElement | null)?.dataset.i ?? -1);
  board.addEventListener('pointerdown', (event) => {
    const i = cellAt(event);
    if (i < 0 || done || shell.blocked) return;
    (event.target as Element).releasePointerCapture?.(event.pointerId);
    begin(i, marking || event.button === 2);
  });
  window.addEventListener('pointermove', (event) => {
    if (stroke === null || !event.buttons) return;
    const i = cellAt(event);
    if (i >= 0) paint(i);
  });
  window.addEventListener('pointerup', () => (stroke = null));
  window.addEventListener('pointercancel', () => (stroke = null));
  board.addEventListener('contextmenu', (event) => event.preventDefault());
  gridKeys(board, () => cells, size);
  board.addEventListener('keydown', (event) => {
    const i = cells.indexOf(event.target as HTMLButtonElement);
    if (i < 0 || !(event.key === ' ' || event.key === 'Enter' || event.key === 'x')) return;
    event.preventDefault();
    begin(i, marking || event.key === 'x');
    stroke = null;
  });

  const tools = [t('fill'), t('mark')].map((label, i) => h('button', { type: 'button', class: 'gp-tool', 'aria-pressed': String(!i), onclick: () => {
    marking = i === 1;
    tools.forEach((tool, k) => tool.setAttribute('aria-pressed', String(k === i)));
  } }, label));
  shell.tools.append(...tools);
  shell.button('newGame', 'restart', () => start(state.level));
  shell.select('difficulty', LEVELS.map((value) => ({ value, text: `${SIZES[value]} × ${SIZES[value]}` })), state.level, (value) => start(value as Level));
  setInterval(() => {
    if (done || shell.blocked || document.hidden) return;
    state.seconds++;
    showTime();
    if (state.seconds % 10 === 0) client.store(state);
  }, 1000);
  client.start();
  build();
};
export { css };
export default main;
