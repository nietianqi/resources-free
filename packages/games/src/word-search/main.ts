import { formatTime, h, localized, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { between, LEVELS, makePuzzle, type Level, type Puzzle } from './logic.ts';
import css from './style.css?inline';
import { THEMES } from './words.ts';

const LABEL = { en: 'Theme', zh: '主题', ja: 'テーマ', es: 'Tema', pt: 'Tema' };
const PAINT = ['#ffb703', '#5fd3a8', '#ff8fa3', '#7cc4ff', '#c9a7ff', '#ff9f5a', '#9be15d', '#ffd9e8', '#7fe7e0', '#e6d36b'];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const themes = Object.entries(localized(client.locale, THEMES as { en: Record<string, string> })).map(([name, list]) => ({ name, list: list.split(' ') }));
  let level: Level = 'easy';
  let theme = Math.floor(Math.random() * themes.length);
  let puzzle: Puzzle;
  let found = new Set<string>();
  let seconds = 0;
  let extra = 0;
  let from = -1;
  let to = -1;
  let pressed = false;
  let over = false;
  let round = 0;
  let cells: HTMLButtonElement[] = [];
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const grid = h('div', { class: 'letters' });
  const list = h('ul', { class: 'words' });
  const area = h('div', { class: 'search' }, h('div', { class: 'sheet' }, grid), list);
  shell.stage.append(area);

  const stroke = (path: number[], paint: string, wide = 0.74) => {
    const at = (cell: number) => [(cell % puzzle.size) + 0.5, Math.floor(cell / puzzle.size) + 0.5];
    const [[x1, y1], [x2, y2]] = [at(path[0]), at(path.at(-1)!)];
    return `<path d="M${x1} ${y1}L${x2 + 0.001} ${y2}" stroke="${paint}" stroke-width="${wide}"/>`;
  };
  const selection = () => (from < 0 ? null : to < 0 ? [from] : between(puzzle.size, from, to));
  const render = () => {
    const current = selection();
    lines.setAttribute('viewBox', `0 0 ${puzzle.size} ${puzzle.size}`);
    lines.innerHTML = puzzle.words.map(({ word, cells: path }, i) => (found.has(word) ? stroke(path, PAINT[i % PAINT.length]) : '')).join('') + (current ? stroke(current, '#ffffffb0') : '');
    [...list.children].forEach((node, i) => {
      const done = found.has(puzzle.words[i].word);
      node.className = done ? 'done' : '';
      (node as HTMLElement).style.setProperty('--paint', PAINT[i % PAINT.length]);
    });
    shell.stat('goal', `${found.size}/${puzzle.words.length}`);
    clock();
  };
  const clock = () => {
    shell.stat('time', formatTime(seconds + extra));
    const best = client.bests[level];
    shell.stat('best', best === undefined ? '–' : formatTime(best));
  };
  /** Words count in both directions, whichever end comes first. */
  const attempt = () => {
    const path = selection();
    const letters = path?.map((cell) => puzzle.letters[cell]).join('') ?? '';
    const back = [...letters].reverse().join('');
    const hit = puzzle.words.find(({ word }) => word === letters || word === back);
    from = to = -1;
    if (!hit || found.has(hit.word)) {
      shell.sound('bad');
      return render();
    }
    found.add(hit.word);
    shell.sound('score');
    shell.say(`${hit.word} ${found.size}/${puzzle.words.length}`);
    if (found.size === puzzle.words.length) finish();
    render();
  };
  const finish = () => {
    over = true;
    const total = seconds + extra;
    const isBest = client.submitScore(total, level);
    client.over(true, level);
    shell.sound('win');
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(total)}`, actions: [{ label: 'again', run: start }] });
    }, 800);
  };
  const cellAt = (event: PointerEvent) => {
    const box = grid.getBoundingClientRect();
    const col = Math.floor(((event.clientX - box.left) / box.width) * puzzle.size);
    const row = Math.floor(((event.clientY - box.top) / box.height) * puzzle.size);
    return col < 0 || row < 0 || col >= puzzle.size || row >= puzzle.size ? -1 : row * puzzle.size + col;
  };
  // Drag along a word, or tap its first and its last letter.
  grid.addEventListener('pointerdown', (event) => {
    if (over || shell.blocked) return;
    const cell = cellAt(event);
    if (cell < 0) return;
    pressed = true;
    grid.setPointerCapture(event.pointerId);
    if (from >= 0 && from !== cell) to = cell;
    else if (from === cell) return void (from = -1, render());
    else from = cell;
    shell.sound('tap');
    render();
  });
  grid.addEventListener('pointermove', (event) => {
    if (!pressed || from < 0) return;
    const cell = cellAt(event);
    if (cell < 0 || cell === to || (cell === from && to < 0)) return;
    if (between(puzzle.size, from, cell)) {
      to = cell;
      render();
    }
  });
  const release = () => {
    if (!pressed) return;
    pressed = false;
    if (from >= 0 && to >= 0 && to !== from) attempt();
    else to = -1;
  };
  grid.addEventListener('pointerup', release);
  grid.addEventListener('pointercancel', release);
  grid.addEventListener('keydown', (event) => {
    if (!['Enter', ' '].includes(event.key) || over || shell.blocked) return;
    event.preventDefault();
    const cell = cells.indexOf(event.target as HTMLButtonElement);
    if (from < 0) from = cell;
    else {
      to = cell;
      return from === to ? void (from = to = -1, render()) : attempt();
    }
    shell.sound('tap');
    render();
  });
  gridKeys(grid, () => cells, () => puzzle.size);

  const start = () => {
    round++;
    shell.hide();
    theme = (theme + 1) % themes.length;
    puzzle = makePuzzle(themes[theme].list, level, Math.random);
    found = new Set();
    seconds = extra = 0;
    from = to = -1;
    over = false;
    cells = puzzle.letters.map((letter, i) => h('button', { type: 'button', tabindex: i ? -1 : 0, 'aria-label': `${letter} ${(i % puzzle.size) + 1}, ${Math.floor(i / puzzle.size) + 1}` }, letter));
    grid.style.setProperty('--n', String(puzzle.size));
    grid.replaceChildren(lines, ...cells);
    list.replaceChildren(...puzzle.words.map(({ word }) => h('li', {}, word)));
    shell.stat('theme', themes[theme].name, localized(client.locale, LABEL));
    client.start();
    render();
  };
  shell.button('newGame', 'restart', start);
  shell.tools.append(h('button', { type: 'button', class: 'gp-tool', onclick: () => {
    const next = puzzle.words.find(({ word }) => !found.has(word));
    if (over || shell.blocked || !next) return;
    extra += 15;
    const node = cells[next.cells[0]];
    node.classList.remove('shine');
    void node.offsetWidth;
    node.classList.add('shine');
    shell.say(`${next.word}: ${node.getAttribute('aria-label')}`);
    clock();
  } }, `${t('hint')} +15 s`));
  shell.select('difficulty', (Object.keys(LEVELS) as Level[]).map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    start();
  });
  setInterval(() => {
    if (over || shell.blocked || document.hidden) return;
    seconds++;
    clock();
  }, 1000);
  start();
};
export { css };
export default main;
