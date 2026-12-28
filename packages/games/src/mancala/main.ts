import { h, localized, type GameMain } from '@gp/game-sdk';
import { choosePit, collect, create, isOver, moves, sow, STORE, type Board, type Level, type Side } from './logic.ts';
import css from './style.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
type Mode = Level | 'two';
const WORDS = {
  en: { turn: 'To move', again: 'One more turn', store: 'store', seeds: 'seeds' },
  zh: { turn: '轮到', again: '再走一次', store: '粮仓', seeds: '颗' },
  ja: { turn: '手番', again: 'もう1回', store: 'ゴール', seeds: '個' },
  es: { turn: 'Juega', again: 'Un turno más', store: 'granero', seeds: 'semillas' },
  pt: { turn: 'Vez de', again: 'Mais uma vez', store: 'celeiro', seeds: 'sementes' },
};
const COLORS = ['#ffc933', '#ff7d6b', '#6fd08c', '#6bb8ff', '#f3ead7'];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  const saved = client.save as Partial<Record<Level, number>> | null;
  const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.[l]) || 0])) as Record<Level, number>;
  let mode: Mode = 'easy';
  let board: Board = create();
  let turn: Side = 0;
  let first: Side = 0;
  let busy = false;
  let over = false;
  let round = 0;
  const note = h('p', { class: 'note' });
  const cells = board.map((_, i) => h('button', { type: 'button', class: i === 6 || i === 13 ? `store s${i}` : 'pit', disabled: i === 6 || i === 13, onclick: () => press(i) }, h('span', { class: 'seeds', 'aria-hidden': 'true' }), h('b')));
  // The far row runs from right to left, as the seeds do.
  shell.stage.append(h('div', { class: 'mancala' }, cells[13], h('div', { class: 'rows' }, h('div', { class: 'far' }, ...cells.slice(7, 13).reverse()), note, h('div', { class: 'near' }, ...cells.slice(0, 6))), cells[6]));

  const name = (side: Side) => (mode === 'two' ? t(side ? 'player2' : 'player1') : t(side ? 'computer' : 'you'));
  const seed = (n: number, i: number) => {
    const ring = i < 1 ? 0 : i < 7 ? 1 : 2;
    const angle = i * 2.4 + n;
    return `<i style="left:${50 + Math.cos(angle) * ring * 15}%;top:${50 + Math.sin(angle) * ring * 15}%;background:${COLORS[(i + n) % COLORS.length]}"></i>`;
  };
  const render = (hot = -1) => {
    const can = busy || over ? [] : moves(board, turn);
    cells.forEach((cell, i) => {
      cell.lastElementChild!.textContent = String(board[i]);
      cell.firstElementChild!.innerHTML = Array.from({ length: Math.min(board[i], 19) }, (_, k) => seed(i, k)).join('');
      cell.classList.toggle('can', can.includes(i));
      cell.classList.toggle('hot', i === hot);
      cell.setAttribute('aria-label', `${name(i < 7 ? 0 : 1)}, ${i === 6 || i === 13 ? words.store : (i % 7) + 1}: ${board[i]} ${words.seeds}`);
    });
    shell.stat('one', board[6], name(0));
    shell.stat('two', board[13], name(1));
    shell.stat('turn', name(turn), words.turn);
    shell.stat('streak', mode === 'two' ? '–' : streak[mode]);
  };
  const relabel = () => [...document.querySelectorAll('.gp-stats dt')].slice(0, 2).forEach((node, i) => (node.textContent = name(i as Side)));
  const finish = () => {
    over = true;
    board = collect(board);
    const gap = board[STORE[0]] - board[STORE[1]];
    if (mode !== 'two') {
      if (gap > 0) client.submitScore(++streak[mode], mode);
      else if (gap < 0) streak[mode] = 0;
      client.store(streak);
      client.over(gap > 0, mode);
    }
    shell.sound(gap > 0 || (gap && mode === 'two') ? 'win' : 'lose');
    render();
    const current = round;
    const title = !gap ? t('draw') : mode === 'two' ? `★ ${name(gap > 0 ? 0 : 1)}` : t(gap > 0 ? 'win' : 'lose');
    setTimeout(() => {
      if (current === round) shell.show({ title, detail: `${name(0)} ${board[6]} : ${board[13]} ${name(1)}`, actions: [{ label: 'again', run: start }] });
    }, 900);
  };
  const play = async (pit: number) => {
    const current = round;
    busy = true;
    note.textContent = '';
    const result = sow(board, pit);
    board = [...board];
    board[pit] = 0;
    for (const at of result.path) {
      board[at]++;
      shell.sound('tap');
      render(at);
      await new Promise((done) => setTimeout(done, 150));
      if (current !== round) return;
    }
    board = result.board;
    if (result.captured) {
      shell.sound('bonus');
      note.textContent = `+${result.captured}`;
    }
    busy = false;
    if (isOver(board)) return finish();
    if (result.again) {
      note.textContent = words.again;
      shell.sound('score');
    } else turn = (1 - turn) as Side;
    shell.say(`${note.textContent} ${name(turn)}`);
    next();
  };
  const next = () => {
    if (mode === 'two' || turn === 0) return render();
    busy = true;
    render();
    const current = round;
    setTimeout(() => {
      if (current === round) void play(choosePit(board, 1, mode as Level, Math.random));
    }, 600);
  };
  const press = (pit: number) => {
    if (busy || over || shell.blocked) return;
    if (!moves(board, turn).includes(pit)) return shell.sound('bad');
    void play(pit);
  };
  const start = () => {
    round++;
    shell.hide();
    board = create();
    turn = first;
    first = (1 - first) as Side;
    busy = over = false;
    note.textContent = '';
    client.start();
    next();
  };
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', [...LEVELS.map((value) => ({ value: value as string, text: t(value) })), { value: 'two', text: t('twoPlayers') }], mode, (value) => {
    mode = value as Mode;
    first = 0;
    relabel();
    start();
  });
  start();
};
export { css };
export default main;
