import { formatTime, h, localized, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { isDone, makePuzzle, SIZES, turn, wet, type Level, type Puzzle } from './logic.ts';
import css from './style.css?inline';

const WORDS = {
  en: { wet: 'Watered', dry: 'dry', on: 'watered' },
  zh: { wet: '已通水', dry: '没水', on: '有水' },
  ja: { wet: '水が届いた', dry: '水なし', on: '水あり' },
  es: { wet: 'Con agua', dry: 'seca', on: 'con agua' },
  pt: { wet: 'Com água', dry: 'seca', on: 'com água' },
};
const ends = (tile: number) => [1, 2, 4, 8].filter((bit) => tile & bit).length;
const LINES = ['M50 50V0', 'M50 50H100', 'M50 50V100', 'M50 50H0'];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  let level: Level = 'easy';
  let puzzle: Puzzle;
  /** Quarter turns so far. They only grow, so every tile turns the same way on the screen. */
  let turns: number[] = [];
  let seconds = 0;
  let over = false;
  let round = 0;
  let cells: HTMLButtonElement[] = [];
  const grid = h('div', { class: 'garden' });
  shell.stage.append(grid);
  gridKeys(grid, () => cells, () => puzzle.size);

  const time = () => {
    shell.stat('time', formatTime(seconds));
    shell.stat('best', client.bests[level] === undefined ? '–' : formatTime(client.bests[level]));
  };
  const render = () => {
    const water = wet(puzzle);
    cells.forEach((cell, i) => {
      cell.classList.toggle('wet', water.has(i));
      cell.setAttribute('aria-label', `${(i % puzzle.size) + 1}, ${Math.floor(i / puzzle.size) + 1}: ${['↑', '→', '↓', '←'].filter((_, way) => puzzle.tiles[i] & (1 << way)).join('')} ${water.has(i) ? words.on : words.dry}`);
      (cell.firstElementChild as SVGElement).style.transform = `rotate(${turns[i] * 90}deg)`;
    });
    shell.stat('wet', `${water.size}/${puzzle.tiles.length}`, words.wet);
    time();
  };
  const press = (cell: number) => {
    if (over || shell.blocked) return;
    puzzle.tiles[cell] = turn(puzzle.tiles[cell]);
    turns[cell]++;
    shell.sound('tap');
    if (isDone(puzzle)) finish();
    render();
  };
  const finish = () => {
    over = true;
    const isBest = client.submitScore(seconds, level);
    client.over(true, level);
    shell.sound('win');
    grid.classList.add('done');
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(seconds)}`, actions: [{ label: 'again', run: start }] });
    }, 1100);
  };
  const start = () => {
    round++;
    shell.hide();
    puzzle = makePuzzle(level, Math.random);
    turns = puzzle.tiles.map(() => 0);
    seconds = 0;
    over = false;
    grid.classList.remove('done');
    grid.style.setProperty('--n', String(puzzle.size));
    cells = puzzle.tiles.map((tile, i) => {
      const node = h('button', { type: 'button', tabindex: i ? -1 : 0, onclick: () => press(i), class: i === puzzle.source ? 'source' : ends(tile) === 1 ? 'flower' : '' });
      const pipe = LINES.filter((_, way) => tile & (1 << way)).join('');
      node.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="rim" d="${pipe}"/><path class="flow" d="${pipe}"/></svg>${i === puzzle.source ? '<i class="tap"></i>' : ends(tile) === 1 ? '<i class="bloom"></i>' : ''}`;
      return node;
    });
    grid.replaceChildren(...cells);
    client.start();
    render();
  };
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', (Object.keys(SIZES) as Level[]).map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    start();
  });
  setInterval(() => {
    if (over || shell.blocked || document.hidden) return;
    seconds++;
    time();
  }, 1000);
  start();
};
export { css };
export default main;
