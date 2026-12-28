import { h, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { chooseMove, movesFor, opening, put, total, type Disc, type Level } from './logic.ts';
import css from './style.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as Partial<Record<Level, number>> | null;
  const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.[l]) || 0])) as Record<Level, number>;
  let level: Level = 'easy';
  let board: Disc[] = opening();
  let past: Disc[][] = [];
  let last = -1;
  let busy = false;
  let over = false;
  let round = 0;
  const cells = board.map((_, i) => h('button', { type: 'button', tabindex: i ? -1 : 0, onclick: () => play(i) }, h('i')));
  const grid = h('div', { class: 'reversi' }, ...cells);
  shell.stage.append(grid);
  gridKeys(grid, () => cells, () => 8);

  const render = () => {
    const open = busy || over ? [] : movesFor(board, 1);
    cells.forEach((cell, i) => {
      cell.className = `${['', 'dark', 'light'][board[i]]} ${open.includes(i) ? 'open' : ''} ${i === last ? 'last' : ''}`;
      cell.setAttribute('aria-label', `${'ABCDEFGH'[i % 8]}${(i >> 3) + 1}: ${['–', '●', '○'][board[i]]}`);
    });
    shell.stat('you', total(board, 1), '●');
    shell.stat('computer', total(board, 2), '○');
    shell.stat('streak', streak[level]);
    undo.disabled = busy || over || !past.length;
  };
  const finish = () => {
    over = true;
    const gap = total(board, 1) - total(board, 2);
    if (gap > 0) client.submitScore(++streak[level], level);
    else if (gap < 0) streak[level] = 0;
    client.store(streak);
    client.over(gap > 0, level);
    shell.sound(gap > 0 ? 'win' : 'lose');
    render();
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(gap > 0 ? 'win' : gap < 0 ? 'lose' : 'draw'), detail: `${total(board, 1)} : ${total(board, 2)}`, actions: [{ label: 'again', run: start }] });
    }, 900);
  };
  /** Gives the turn to whoever can move. A side without a move is skipped. */
  const turn = (disc: Disc) => {
    const mine = movesFor(board, 1).length;
    const theirs = movesFor(board, 2).length;
    if (!mine && !theirs) return finish();
    busy = disc === 2 ? theirs > 0 : mine === 0;
    render();
    if (!busy) return shell.say(t('yourTurn'));
    shell.say(t('thinking'));
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      last = chooseMove(board, 2, level, Math.random);
      board = put(board, last, 2);
      shell.sound('move');
      turn(1);
    }, 520);
  };
  const play = (cell: number) => {
    if (busy || over || shell.blocked) return;
    if (!movesFor(board, 1).includes(cell)) return shell.sound('bad');
    past.push(board);
    board = put(board, cell, 1);
    last = cell;
    shell.sound('tap');
    turn(2);
  };
  const start = () => {
    shell.hide();
    round++;
    board = opening();
    past = [];
    last = -1;
    busy = over = false;
    client.start();
    render();
  };
  shell.button('newGame', 'restart', start);
  const undo = shell.button('undo', 'undo', () => {
    if (busy || over || !past.length) return;
    board = past.pop()!;
    last = -1;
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
