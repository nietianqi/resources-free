import { h, localized, type GameMain } from '@gp/game-sdk';
import { area, flood, isDone, LEVELS, makeGame, type Grid, type Level } from './logic.ts';
import css from './style.css?inline';

const WORDS = {
  en: { filled: 'Filled', color: 'Color' },
  zh: { filled: '已占领', color: '颜色' },
  ja: { filled: '広がり', color: '色' },
  es: { filled: 'Cubierto', color: 'Color' },
  pt: { filled: 'Coberto', color: 'Cor' },
};
const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  let level: Level = 'easy';
  let grid: Grid = [];
  let first: Grid = [];
  let limit = 0;
  let moves = 0;
  let over = false;
  let round = 0;
  let cells: HTMLElement[] = [];
  const board = h('div', { class: 'flood', role: 'img' });
  const palette = h('div', { class: 'colors' });
  shell.stage.append(h('div', { class: 'spill' }, board, palette));

  const render = () => {
    const { size } = LEVELS[level];
    const mine = area(grid, size);
    cells.forEach((cell, i) => (cell.className = `f${grid[i]}${mine.has(i) ? ' mine' : ''}`));
    const share = Math.floor((mine.size / grid.length) * 100);
    board.setAttribute('aria-label', `${words.filled}: ${share}%`);
    [...palette.children].forEach((node, i) => ((node as HTMLButtonElement).disabled = i === grid[0]));
    shell.stat('moves', `${moves}/${limit}`);
    shell.stat('filled', `${share}%`, words.filled);
    shell.stat('best', client.bests[level] ?? '–');
  };
  const pick = (color: number) => {
    if (over || shell.blocked || color === grid[0]) return;
    grid = flood(grid, LEVELS[level].size, color);
    moves++;
    shell.sound('tap');
    const won = isDone(grid);
    if (won || moves >= limit) {
      over = true;
      const isBest = won && client.submitScore(moves, level);
      client.over(won, level);
      shell.sound(won ? 'win' : 'lose');
      const current = round;
      setTimeout(() => {
        if (current === round) shell.show({ title: t(isBest ? 'newBest' : won ? 'win' : 'lose'), detail: `${t('moves')}: ${moves}/${limit}`, actions: won ? [{ label: 'again', run: start }] : [{ label: 'restart', run: () => begin(first) }, { label: 'newGame', run: start }] });
      }, 800);
    }
    render();
  };
  const begin = (board_: Grid) => {
    round++;
    shell.hide();
    grid = [...board_];
    moves = 0;
    over = false;
    client.start();
    render();
  };
  const start = () => {
    const made = makeGame(level, Math.random);
    const { size, colors } = LEVELS[level];
    first = made.grid;
    limit = made.limit;
    board.style.setProperty('--n', String(size));
    cells = first.map((_, i) => h('i', { onclick: () => pick(grid[i]) }));
    board.replaceChildren(...cells);
    palette.replaceChildren(...Array.from({ length: colors }, (_, i) => h('button', { type: 'button', class: `f${i}`, 'aria-label': `${words.color} ${i + 1}`, onclick: () => pick(i) }, String(i + 1))));
    begin(first);
  };
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return;
    const digit = Number(event.key);
    if (digit >= 1 && digit <= LEVELS[level].colors) pick(digit - 1);
  });
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', (Object.keys(LEVELS) as Level[]).map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    start();
  });
  start();
};
export { css };
export default main;
