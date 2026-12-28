import { h, type GameMain } from '@gp/game-sdk';
import { chooseMove, HEIGHT, landing, WIDTH, winner, type Disc, type Level } from './logic.ts';
import css from './style.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as Partial<Record<Level, number>> | null;
  const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.[l]) || 0])) as Record<Level, number>;
  let level: Level = 'easy';
  let board: Disc[] = Array(WIDTH * HEIGHT).fill(0);
  let history: number[] = [];
  let line: number[] = [];
  let busy = false;
  let over = false;
  let round = 0;
  const cells = board.map(() => h('span', {}, h('i')));
  // One button for each column, so the whole column can be pressed.
  const columns = Array.from({ length: WIDTH }, (_, x) =>
    h('button', { type: 'button', onclick: () => play(x) }, ...cells.filter((_c, i) => i % WIDTH === x)));
  shell.stage.append(h('div', { class: 'four' }, ...columns));

  const render = () => {
    cells.forEach((cell, i) => (cell.className = `${['', 'one', 'two'][board[i]]} ${line.includes(i) ? 'line' : ''} ${history.at(-1) === i ? 'last' : ''}`));
    columns.forEach((column, x) => {
      column.setAttribute('aria-label', `${x + 1}: ${Array.from({ length: HEIGHT }, (_, y) => ['–', '●', '○'][board[(HEIGHT - 1 - y) * WIDTH + x]]).join(' ')}`);
    });
    shell.stat('streak', streak[level]);
    shell.stat('best', client.bests[level] ?? 0);
    undo.disabled = busy || over || history.length < 2;
  };
  const finish = (disc: Disc) => {
    over = true;
    if (disc === 1) client.submitScore(++streak[level], level);
    else if (disc === 2) streak[level] = 0;
    client.store(streak);
    client.over(disc === 1, level);
    shell.sound(disc === 1 ? 'win' : 'lose');
    render();
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(disc === 1 ? 'win' : disc ? 'lose' : 'draw'), actions: [{ label: 'again', run: start }] });
    }, 1100);
  };
  /** Returns true when the move ends the game. */
  const drop = (column: number, disc: Disc): boolean => {
    const cell = landing(board, column);
    board[cell] = disc;
    history.push(cell);
    shell.sound('tap');
    line = winner(board) ?? [];
    if (line.length) finish(disc);
    else if (history.length === board.length) finish(0);
    else return false;
    return true;
  };
  const play = (column: number) => {
    if (busy || over || shell.blocked) return;
    if (landing(board, column) < 0) return shell.sound('bad');
    if (drop(column, 1)) return;
    busy = true;
    shell.say(t('thinking'));
    render();
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      const reply = chooseMove(board, 2, level, Math.random);
      busy = false;
      if (!drop(reply, 2)) {
        render();
        shell.say(`${t('yourTurn')} (${reply + 1})`);
      }
    }, 420);
  };
  const start = () => {
    shell.hide();
    round++;
    board = Array(WIDTH * HEIGHT).fill(0);
    history = [];
    line = [];
    busy = over = false;
    client.start();
    render();
  };
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLSelectElement || event.ctrlKey || event.metaKey) return;
    if (/^[1-7]$/.test(event.key)) return play(Number(event.key) - 1);
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const at = columns.indexOf(document.activeElement as HTMLButtonElement);
    columns[at < 0 ? 3 : (at + step + WIDTH) % WIDTH].focus();
  });
  shell.button('newGame', 'restart', start);
  const undo = shell.button('undo', 'undo', () => {
    if (busy || over) return;
    for (const cell of history.splice(-2)) board[cell] = 0;
    render();
  });
  shell.select('difficulty', LEVELS.map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    start();
  });
  start();
};
export { css };
export default main;
