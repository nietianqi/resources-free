import { h, type GameMain } from '@gp/game-sdk';
import { chooseMove, SIZE, winningLine, type Level, type Stone } from './logic.ts';
import css from './style.css?inline';

const STARS = [3, 7, 11].flatMap((y) => [3, 7, 11].map((x) => y * SIZE + x));

const main: GameMain = (shell) => {
  const { t, client } = shell;
  let board: Stone[] = [];
  let history: number[] = [];
  let line: number[] = [];
  let busy = false;
  let over = false;
  let level: Level = 'easy';
  let round = 0;
  const saved = client.save as Partial<Record<Level, number>> | null;
  const streak: Record<Level, number> = { easy: Number(saved?.easy) || 0, hard: Number(saved?.hard) || 0 };

  const cells = Array.from({ length: SIZE * SIZE }, (_, i) =>
    h('button', { type: 'button', tabindex: i === 112 ? 0 : -1, onclick: () => play(i) }));
  shell.stage.append(h('div', { class: 'goban' }, ...cells));

  const render = () => {
    cells.forEach((cell, i) => {
      cell.className = [
        ['', 'one', 'two'][board[i]],
        !board[i] && STARS.includes(i) ? 'star' : '',
        history.at(-1) === i ? 'last' : '',
        line.includes(i) ? 'line' : '',
      ].join(' ').trim();
      cell.setAttribute('aria-label', `${String.fromCharCode(65 + (i % SIZE))}${Math.floor(i / SIZE) + 1}: ${['–', '●', '○'][board[i]]}`);
    });
    shell.stat('streak', streak[level]);
    shell.stat('best', client.bests[level] ?? 0);
    undo.disabled = busy || over || history.length < 2;
  };
  const finish = (winner: Stone) => {
    over = true;
    const won = winner === 1;
    if (won) client.submitScore(++streak[level], level);
    else if (winner === 2) streak[level] = 0;
    client.store(streak);
    client.over(won, level);
    shell.sound(won ? 'win' : 'lose');
    render();
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(won ? 'win' : winner ? 'lose' : 'draw'), actions: [{ label: 'again', run: start }] });
    }, 900);
  };
  /** Returns true when the move ends the game. */
  const put = (cell: number, stone: Stone): boolean => {
    board[cell] = stone;
    history.push(cell);
    shell.sound('tap');
    line = winningLine(board, cell) ?? [];
    if (line.length) finish(stone);
    else if (history.length === board.length) finish(0);
    else return false;
    return true;
  };
  const play = (cell: number) => {
    if (busy || over || shell.blocked || board[cell]) return;
    if (put(cell, 1)) return;
    busy = true;
    shell.say(t('thinking'));
    render();
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      const reply = chooseMove(board, 2, level, Math.random);
      busy = false;
      if (!put(reply, 2)) {
        render();
        shell.say(t('yourTurn'));
      }
    }, 260);
  };
  const start = () => {
    shell.hide();
    round++;
    board = Array(SIZE * SIZE).fill(0);
    history = [];
    line = [];
    busy = over = false;
    client.start();
    render();
  };

  shell.stage.addEventListener('keydown', (event) => {
    const i = cells.indexOf(event.target as HTMLButtonElement);
    const step = { ArrowUp: -SIZE, ArrowDown: SIZE, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (i < 0 || !step) return;
    event.preventDefault();
    const next = cells[i + step];
    if (!next) return;
    cells[i].tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  });
  shell.button('newGame', 'restart', start);
  const undo = shell.button('undo', 'undo', () => {
    for (const cell of history.splice(-2)) board[cell] = 0;
    render();
  });
  shell.select('difficulty', [{ value: 'easy', text: t('easy') }, { value: 'hard', text: t('hard') }], level, (value) => {
    level = value as Level;
    start();
  });
  start();
};
export { css };
export default main;
