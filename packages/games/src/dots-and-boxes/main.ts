import { h, type GameMain } from '@gp/game-sdk';
import { chooseEdge, create, draw, EDGES, FLAT, isOver, open, owned, SIZE, type Level, type State } from './logic.ts';
import css from './style.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
type Mode = Level | 'two';

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as Partial<Record<Level, number>> | null;
  const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.[l]) || 0])) as Record<Level, number>;
  let mode: Mode = 'easy';
  let s: State = create();
  let first: 1 | 2 = 1;
  let last = -1;
  let busy = false;
  let over = false;
  let round = 0;
  /** Column and row of an edge in a grid where dots, edges and boxes each have a track. */
  const place = (edge: number) => (edge < FLAT ? [(edge % SIZE) * 2 + 2, Math.floor(edge / SIZE) * 2 + 1] : [((edge - FLAT) % (SIZE + 1)) * 2 + 1, Math.floor((edge - FLAT) / (SIZE + 1)) * 2 + 2]);
  const at = (col: number, row: number) => `grid-area:${row}/${col}`;
  const boxes = Array.from({ length: SIZE * SIZE }, (_, i) => h('i', { class: 'box', style: at((i % SIZE) * 2 + 2, Math.floor(i / SIZE) * 2 + 2) }));
  const dots = Array.from({ length: (SIZE + 1) ** 2 }, (_, i) => h('i', { class: 'dot', style: at((i % (SIZE + 1)) * 2 + 1, Math.floor(i / (SIZE + 1)) * 2 + 1) }));
  const edges = Array.from({ length: EDGES }, (_, i) => {
    const [col, row] = place(i);
    return h('button', { type: 'button', tabindex: i ? -1 : 0, class: 'edge', style: at(col, row), onclick: () => press(i) });
  });
  const board = h('div', { class: 'dab' }, ...boxes, ...edges, ...dots);
  shell.stage.append(board);
  // Arrow keys go to the nearest line in that direction.
  board.addEventListener('keydown', (event) => {
    const from = edges.indexOf(event.target as HTMLButtonElement);
    const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
    if (from < 0 || !way) return;
    event.preventDefault();
    const [x, y] = place(from);
    const rated = edges.map((node, i) => {
      const [cx, cy] = place(i);
      const ahead = (cx - x) * way[0] + (cy - y) * way[1];
      return { node, cost: ahead > 0 ? ahead + 2.1 * (Math.abs((cx - x) * way[1]) + Math.abs((cy - y) * way[0])) : Infinity };
    }).reduce((a, b) => (b.cost < a.cost ? b : a));
    if (rated.cost === Infinity) return;
    edges[from].tabIndex = -1;
    rated.node.tabIndex = 0;
    rated.node.focus();
  });

  const name = (who: 1 | 2) => (mode === 'two' ? t(who === 1 ? 'player1' : 'player2') : t(who === 1 ? 'you' : 'computer'));
  const render = () => {
    edges.forEach((node, i) => {
      node.className = `edge ${i < FLAT ? 'flat' : 'tall'}${s.edges[i] ? ` p${s.edges[i]}` : ''}${i === last ? ' last' : ''}`;
      const [col, row] = place(i);
      node.setAttribute('aria-label', `${col}, ${row}: ${s.edges[i] ? name(s.edges[i] as 1 | 2) : '–'}`);
    });
    boxes.forEach((node, i) => (node.className = `box${s.boxes[i] ? ` p${s.boxes[i]}` : ''}`));
    board.dataset.turn = over || busy ? '' : String(s.turn);
    shell.stat('one', owned(s, 1), `■ ${name(1)}`);
    shell.stat('two', owned(s, 2), `● ${name(2)}`);
    shell.stat('streak', mode === 'two' ? '–' : streak[mode]);
  };
  const relabel = () => [...document.querySelectorAll('.gp-stats dt')].slice(0, 2).forEach((node, i) => (node.textContent = `${i ? '●' : '■'} ${name(i ? 2 : 1)}`));
  const finish = () => {
    over = true;
    const won = owned(s, 1) > owned(s, 2);
    if (mode !== 'two') {
      if (won) client.submitScore(++streak[mode], mode);
      else streak[mode] = 0;
      client.store(streak);
      client.over(won, mode);
    }
    shell.sound(won || mode === 'two' ? 'win' : 'lose');
    render();
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: mode === 'two' ? `★ ${name(won ? 1 : 2)}` : t(won ? 'win' : 'lose'), detail: `${name(1)} ${owned(s, 1)} : ${owned(s, 2)} ${name(2)}`, actions: [{ label: 'again', run: start }] });
    }, 900);
  };
  const put = (edge: number) => {
    const closed = draw(s, edge);
    last = edge;
    shell.sound(closed.length ? 'score' : 'tap');
    if (isOver(s)) return finish();
    next();
  };
  const next = () => {
    busy = mode !== 'two' && s.turn === 2;
    render();
    shell.say(name(s.turn));
    if (!busy) return;
    const current = round;
    setTimeout(() => {
      if (current === round) put(chooseEdge(s, mode as Level, Math.random));
    }, 420);
  };
  const press = (edge: number) => {
    if (busy || over || shell.blocked) return;
    if (!open(s).includes(edge)) return shell.sound('bad');
    put(edge);
  };
  const start = () => {
    round++;
    shell.hide();
    s = create(first);
    first = first === 1 ? 2 : 1;
    last = -1;
    over = false;
    client.start();
    next();
  };
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', [...LEVELS.map((value) => ({ value: value as string, text: t(value) })), { value: 'two', text: t('twoPlayers') }], mode, (value) => {
    mode = value as Mode;
    first = 1;
    relabel();
    start();
  });
  start();
};
export { css };
export default main;
