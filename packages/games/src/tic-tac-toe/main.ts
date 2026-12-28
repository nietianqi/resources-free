import { h, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { chooseCell, free, winner, type Level, type Mark } from './logic.ts';
import css from './style.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
type Mode = Level | 'two';
const ART = {
  1: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M24 24 76 76" pathLength="1"/><path d="M76 24 24 76" pathLength="1"/></svg>',
  2: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="28" pathLength="1"/></svg>',
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as Partial<Record<Level, number>> | null;
  const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.[l]) || 0])) as Record<Level, number>;
  let mode: Mode = 'easy';
  let board = Array<Mark>(9).fill(0);
  let turn: Mark = 1;
  /** Who begins the round. It changes after every round. */
  let first: Mark = 1;
  let wins = [0, 0, 0];
  let busy = false;
  let over = false;
  let round = 0;
  const cells = board.map((_, i) => h('button', { type: 'button', tabindex: i ? -1 : 0, onclick: () => press(i) }));
  const strike = h('i');
  const grid = h('div', { class: 'ttt' }, ...cells, strike);
  shell.stage.append(grid);
  gridKeys(grid, () => cells, () => 3);

  const name = (who: Mark) => (mode === 'two' ? t(who === 1 ? 'player1' : 'player2') : t(who === 1 ? 'you' : 'computer'));
  const render = () => {
    cells.forEach((cell, i) => {
      const mark = board[i];
      if (cell.dataset.mark !== String(mark)) {
        cell.dataset.mark = String(mark);
        cell.innerHTML = mark ? ART[mark] : '';
      }
      cell.className = mark === 1 ? 'x' : mark === 2 ? 'o' : '';
      cell.setAttribute('aria-label', `${(i % 3) + 1}, ${Math.floor(i / 3) + 1}: ${mark ? `${mark === 1 ? 'X' : 'O'}` : '–'}`);
    });
    grid.dataset.turn = busy || over ? '' : String(turn);
    shell.stat('one', wins[1], `✕ ${name(1)}`);
    shell.stat('two', wins[2], `◯ ${name(2)}`);
    shell.stat('draw', wins[0]);
    shell.stat('streak', mode === 'two' ? '–' : streak[mode]);
  };
  /** The labels of the first two values name the players, so they change with the mode. */
  const relabel = () => [...document.querySelectorAll('.gp-stats dt')].slice(0, 2).forEach((node, i) => (node.textContent = `${i ? '◯' : '✕'} ${name(i ? 2 : 1)}`));
  const finish = (who: Mark, line: number[]) => {
    over = true;
    wins[who]++;
    first = (3 - first) as Mark;
    if (mode !== 'two') {
      if (who === 1) client.submitScore(++streak[mode], mode);
      else if (who === 2) streak[mode] = 0;
      client.store(streak);
      client.over(who === 1, mode);
    }
    if (line.length) {
      const [a, , c] = line;
      const at = (cell: number) => [(cell % 3) * 100 + 50, Math.floor(cell / 3) * 100 + 50];
      const [[x1, y1], [x2, y2]] = [at(a), at(c)];
      strike.innerHTML = `<svg viewBox="0 0 300 300"><path pathLength="1" d="M${x1 - (x2 - x1) * 0.14} ${y1 - (y2 - y1) * 0.14}L${x2 + (x2 - x1) * 0.14} ${y2 + (y2 - y1) * 0.14}"/></svg>`;
    }
    shell.sound(who === 0 ? 'bad' : who === 2 && mode !== 'two' ? 'lose' : 'win');
    render();
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      const title = !who ? t('draw') : mode === 'two' ? `${name(who)} (${who === 1 ? 'X' : 'O'})` : t(who === 1 ? 'win' : 'lose');
      shell.show({ title: who && mode === 'two' ? `★ ${title}` : title, detail: `${name(1)} ${wins[1]} : ${wins[2]} ${name(2)}`, actions: [{ label: 'again', run: start }] });
    }, 900);
  };
  const put = (cell: number) => {
    board[cell] = turn;
    shell.sound('tap');
    const end = winner(board);
    if (end) return finish(end.who, end.line);
    if (!free(board).length) return finish(0, []);
    turn = (3 - turn) as Mark;
    next();
  };
  const next = () => {
    if (mode === 'two' || turn === 1) {
      busy = false;
      shell.say(mode === 'two' ? name(turn) : t('yourTurn'));
      return render();
    }
    busy = true;
    render();
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      busy = false;
      put(chooseCell(board, 2, mode as Level, Math.random));
    }, 450);
  };
  const press = (cell: number) => {
    if (busy || over || shell.blocked) return;
    if (board[cell]) return shell.sound('bad');
    put(cell);
  };
  const start = () => {
    round++;
    shell.hide();
    board = Array<Mark>(9).fill(0);
    strike.replaceChildren();
    turn = first;
    busy = over = false;
    client.start();
    next();
  };
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', [...LEVELS.map((value) => ({ value: value as string, text: t(value) })), { value: 'two', text: t('twoPlayers') }], mode, (value) => {
    mode = value as Mode;
    wins = [0, 0, 0];
    first = 1;
    start();
    relabel();
  });
  start();
};
export { css };
export default main;
