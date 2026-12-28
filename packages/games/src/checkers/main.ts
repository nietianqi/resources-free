import { h, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { apply, chooseMove, count, isKing, movesFor, opening, QUIET_LIMIT, sideOf, type Level, type Move, type Piece } from './logic.ts';
import css from './style.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as Partial<Record<Level, number>> | null;
  const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.[l]) || 0])) as Record<Level, number>;
  let level: Level = 'easy';
  let board: Piece[] = opening();
  /** What is drawn. It differs from the board while a capture with several jumps is under way. */
  let view: Piece[] = board;
  let path: number[] = [];
  let past: { board: Piece[]; quiet: number }[] = [];
  let trail: number[] = [];
  let quiet = 0;
  let busy = false;
  let over = false;
  let round = 0;
  const cells = board.map((_, i) => {
    const dark = ((i >> 3) + i) % 2 === 1;
    return h('button', { type: 'button', tabindex: i ? -1 : 0, class: dark ? 'dark' : '', onclick: () => press(i) }, h('i'));
  });
  const grid = h('div', { class: 'checkers' }, ...cells);
  shell.stage.append(grid);
  gridKeys(grid, () => cells, () => 8);

  const legal = (): Move[] => (busy || over ? [] : movesFor(board, 1).filter((move) => path.every((cell, i) => move.path[i] === cell)));
  const render = () => {
    const moves = legal();
    const next = path.length ? moves.map((move) => move.path[path.length]) : [];
    const starts = path.length ? [] : moves.map((move) => move.path[0]);
    cells.forEach((cell, i) => {
      const piece = view[i];
      cell.className = [((i >> 3) + i) % 2 ? 'dark' : '', piece ? (sideOf(piece) === 1 ? 'mine' : 'theirs') : '', isKing(piece) ? 'king' : '', next.includes(i) ? 'next' : '', starts.includes(i) ? 'can' : '', i === path.at(-1) ? 'held' : '', trail.includes(i) ? 'trail' : ''].join(' ');
      cell.setAttribute('aria-label', `${'ABCDEFGH'[i % 8]}${8 - (i >> 3)}: ${piece ? `${t(sideOf(piece) === 1 ? 'you' : 'computer')}${isKing(piece) ? ' ♛' : ''}` : '–'}`);
    });
    shell.stat('you', count(view, 1));
    shell.stat('computer', count(view, 2));
    shell.stat('streak', streak[level]);
    undo.disabled = busy || over || !past.length;
  };
  const finish = (result: 'win' | 'lose' | 'draw') => {
    over = true;
    if (result === 'win') client.submitScore(++streak[level], level);
    else if (result === 'lose') streak[level] = 0;
    client.store(streak);
    client.over(result === 'win', level);
    shell.sound(result === 'win' ? 'win' : 'lose');
    render();
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(result), detail: `${t('you')} ${count(board, 1)} : ${count(board, 2)} ${t('computer')}`, actions: [{ label: 'again', run: start }] });
    }, 800);
  };
  const play = (move: Move) => {
    // Without a capture or a move of a man the game drifts towards a draw.
    quiet = move.taken.length || !isKing(board[move.path[0]]) ? 0 : quiet + 1;
    board = view = apply(board, move);
    trail = move.path;
    path = [];
  };
  /** The board after the first jumps of a longer capture. */
  const partly = (move: Move, steps: number): Piece[] => {
    const next = [...board];
    next[move.path[steps]] = next[move.path[0]];
    if (steps) next[move.path[0]] = 0;
    for (const cell of move.taken.slice(0, steps)) next[cell] = 0;
    return next;
  };
  const reply = () => {
    if (!movesFor(board, 2).length) return finish('win');
    if (quiet >= QUIET_LIMIT) return finish('draw');
    busy = true;
    render();
    shell.say(t('thinking'));
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      const move = chooseMove(board, level, Math.random);
      let step = 0;
      const go = () => {
        if (current !== round) return;
        step++;
        shell.sound(move.taken.length ? 'hit' : 'move');
        if (step < move.path.length - 1) {
          view = partly(move, step);
          trail = move.path.slice(0, step + 1);
          render();
          return void setTimeout(go, 330);
        }
        play(move);
        busy = false;
        if (!movesFor(board, 1).length) return finish('lose');
        if (quiet >= QUIET_LIMIT) return finish('draw');
        render();
        shell.say(t('yourTurn'));
      };
      go();
    }, 420);
  };
  const press = (cell: number) => {
    if (busy || over || shell.blocked) return;
    const moves = legal();
    if (path.length && moves.some((move) => move.path[path.length] === cell)) {
      path = [...path, cell];
      const move = legal()[0];
      const steps = path.length - 1;
      shell.sound(move.taken.length ? 'score' : 'tap');
      if (steps === move.path.length - 1) {
        past.push({ board, quiet });
        play(move);
        render();
        return reply();
      }
      view = partly(move, steps);
      // With only one way to go on, the piece jumps by itself.
      const rest = legal();
      if (rest.length === 1) setTimeout(() => press(rest[0].path[steps + 1]), 260);
      return render();
    }
    if (path.length > 1) return shell.sound('bad');
    const mine = movesFor(board, 1).some((move) => move.path[0] === cell);
    shell.sound(mine ? 'tap' : 'bad');
    path = mine && path[0] !== cell ? [cell] : [];
    render();
  };
  const start = () => {
    round++;
    shell.hide();
    board = view = opening();
    path = [];
    past = [];
    trail = [];
    quiet = 0;
    busy = over = false;
    client.start();
    render();
  };
  shell.button('newGame', 'restart', start);
  const undo = shell.button('undo', 'undo', () => {
    if (busy || over || !past.length || shell.blocked) return;
    ({ board, quiet } = past.pop()!);
    view = board;
    path = [];
    trail = [];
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
