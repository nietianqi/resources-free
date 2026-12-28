import { formatTime, h, localized, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { create, isStuck, jump, pegs, SIZE, targets, type Board, type Level } from './logic.ts';
import css from './style.css?inline';

const WORDS = {
  en: { pegs: 'Pegs', left: 'Pegs left', hole: 'empty', peg: 'peg' },
  zh: { pegs: '棋子', left: '剩余棋子', hole: '空', peg: '棋子' },
  ja: { pegs: 'ペグ', left: '残りのペグ', hole: '空き', peg: 'ペグ' },
  es: { pegs: 'Fichas', left: 'Fichas restantes', hole: 'vacío', peg: 'ficha' },
  pt: { pegs: 'Pinos', left: 'Pinos restantes', hole: 'vazio', peg: 'pino' },
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  let level: Level = 'easy';
  let board: Board = create(level);
  let past: Board[] = [];
  let held = -1;
  let seconds = 0;
  let over = false;
  let round = 0;
  const cells = board.map((_, i) => h('button', { type: 'button', tabindex: i === 24 ? 0 : -1, onclick: () => press(i) }));
  const grid = h('div', { class: 'pegs' }, ...cells);
  shell.stage.append(grid);
  gridKeys(grid, () => cells, () => SIZE);

  const time = () => {
    shell.stat('time', formatTime(seconds));
    shell.stat('best', client.bests[level] === undefined ? '–' : formatTime(client.bests[level]));
  };
  const render = () => {
    const aims = held < 0 ? [] : targets(board, held);
    cells.forEach((cell, i) => {
      const peg = board[i];
      cell.className = peg === null ? 'out' : [peg ? 'peg' : 'hole', i === held && 'held', aims.includes(i) && 'aim', peg && !over && targets(board, i).length && 'can'].filter(Boolean).join(' ');
      cell.setAttribute('aria-label', `${(i % SIZE) + 1}, ${Math.floor(i / SIZE) + 1}: ${peg ? words.peg : words.hole}`);
      cell.setAttribute('aria-hidden', String(peg === null));
    });
    shell.stat('pegs', pegs(board), words.pegs);
    undo.disabled = !past.length;
    time();
  };
  const back = () => {
    if (!past.length || shell.blocked) return;
    board = past.pop()!;
    held = -1;
    over = false;
    shell.sound('move');
    render();
  };
  const go = (from: number, to: number) => {
    past.push(board);
    board = jump(board, from, to);
    held = -1;
    shell.sound('score');
    if (!isStuck(board)) return render();
    over = true;
    const left = pegs(board);
    const won = left === 1;
    const isBest = won && client.submitScore(seconds, level);
    client.over(won, level);
    shell.sound(won ? 'win' : 'bad');
    render();
    const current = round;
    setTimeout(() => {
      if (current !== round || !over) return;
      shell.show({
        title: won ? t(isBest ? 'newBest' : 'win') : `${words.left}: ${left}`,
        detail: `${t('time')}: ${formatTime(seconds)}`,
        actions: won ? [{ label: 'again', run: start }] : [{ label: 'undo', run: back }, { label: 'newGame', run: start }],
      });
    }, 700);
  };
  const press = (cell: number) => {
    if (over || shell.blocked || board[cell] === null) return;
    if (held >= 0 && targets(board, held).includes(cell)) return go(held, cell);
    const aims = targets(board, cell);
    if (!aims.length) {
      held = -1;
      shell.sound('bad');
      return render();
    }
    if (aims.length === 1 && held < 0) return go(cell, aims[0]);
    held = held === cell ? -1 : cell;
    shell.sound('tap');
    render();
  };
  const start = () => {
    round++;
    shell.hide();
    board = create(level);
    past = [];
    held = -1;
    seconds = 0;
    over = false;
    client.start();
    render();
  };
  shell.button('newGame', 'restart', start);
  const undo = shell.button('undo', 'undo', back);
  shell.select('difficulty', (['easy', 'medium', 'hard'] as Level[]).map((value) => ({ value, text: t(value) })), level, (value) => {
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
