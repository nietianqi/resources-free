import { formatTime, h, type GameMain } from '@gp/game-sdk';
import { autoCard, bestTarget, deal, isRed, isTable, isWon, move, pickUp, rank, suit, turn, type Card, type Pile, type Table } from './logic.ts';
import css from './style.css?inline';

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
type Level = 'easy' | 'hard';
interface Save { table: Table; seconds: number; moves: number }

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as Save | null;
  let table: Table = isTable(saved?.table) ? saved!.table : deal(1, Math.random);
  let seconds = isTable(saved?.table) ? Number(saved!.seconds) || 0 : 0;
  let moves = isTable(saved?.table) ? Number(saved!.moves) || 0 : 0;
  let past: string[] = [];
  let done = false;
  let finishing = false;
  let round = 0;
  const level = (): Level => (table.draw === 1 ? 'easy' : 'hard');

  const slot = (name: string, text = '') => h('div', { class: `slot ${name}`, 'aria-hidden': 'true' }, text);
  const stock = h('button', { type: 'button', class: 'slot stock', onclick: () => act(() => turn(table)) });
  const homes = SUITS.map((s) => slot('home', s));
  const columns = Array.from({ length: 7 }, () => slot('column'));
  const cards = Array.from({ length: 52 }, (_, card) =>
    h('button', { type: 'button', class: `card ${isRed(card) ? 'red' : ''}`, onclick: () => press(card) },
      h('b', {}, RANKS[rank(card)]), h('i', {}, SUITS[suit(card)]), h('span', {}, SUITS[suit(card)])));
  const board = h('div', { class: 'klondike' }, ...homes, ...columns, ...cards, stock);
  shell.stage.append(board);

  let unit = 0; // width of one column
  let height = 0;
  const cardHeight = () => unit * 1.28;
  const place = (node: HTMLElement, x: number, y: number, z: number) => {
    node.style.transform = `translate(${x}px, ${y}px)`;
    node.style.zIndex = String(z);
  };
  const render = () => {
    stock.classList.toggle('empty', !table.stock.length);
    stock.textContent = table.stock.length ? String(table.stock.length) : '↻';
    stock.setAttribute('aria-label', `${t('next')}: ${table.stock.length}`);
    place(stock, 0, 0, 60);
    const show = (card: Card, x: number, y: number, z: number, up: boolean, active: boolean) => {
      const node = cards[card];
      node.classList.toggle('down', !up);
      node.disabled = !active;
      node.setAttribute('aria-label', up ? `${RANKS[rank(card)]}${SUITS[suit(card)]}` : '?');
      place(node, x, y, z);
    };
    table.stock.forEach((card, i) => show(card, 0, 0, i, false, false));
    const fan = Math.min(3, table.draw);
    table.waste.forEach((card, i) => {
      const back = Math.min(fan - 1, table.waste.length - 1 - i);
      const shown = Math.min(fan, table.waste.length);
      show(card, unit * (1 + (shown - 1 - back) * 0.3), 0, i, true, i === table.waste.length - 1);
    });
    table.homes.forEach((home, i) => {
      place(homes[i], unit * (3 + i), 0, 0);
      home.forEach((card, z) => show(card, unit * (3 + i), 0, z, true, z === home.length - 1));
    });
    const top = cardHeight() + unit * 0.14;
    table.columns.forEach(({ cards: list, hidden }, i) => {
      place(columns[i], unit * i, top, 0);
      const open = Math.max(0, list.length - 1 - hidden);
      const room = height - top - cardHeight();
      const step = Math.min(unit * 0.4, room / Math.max(1, open + hidden * 0.45));
      list.forEach((card, z) => show(card, unit * i, top + Math.min(z, hidden) * step * 0.45 + Math.max(0, z - hidden) * step, z + 1, z >= hidden, z >= hidden));
    });
    undo.disabled = !past.length || done;
    shell.stat('moves', moves);
    showTime();
  };
  const showTime = () => {
    shell.stat('time', formatTime(seconds));
    const best = client.bests[level()];
    shell.stat('best', best === undefined ? '–' : formatTime(best));
  };
  const persist = () => client.store(done ? null : { table, seconds, moves });
  const act = (change: () => boolean, silent = false): boolean => {
    if (done || shell.blocked) return false;
    const before = JSON.stringify(table);
    if (!change()) return false;
    past.push(before);
    if (past.length > 300) past.shift();
    moves++;
    if (!silent) shell.sound('move');
    if (isWon(table)) finish();
    else persist();
    render();
    if (!done && !finishing && autoCard(table) !== null) complete();
    return true;
  };
  /** Everything is face up and in order: the rest plays itself. */
  const complete = () => {
    finishing = true;
    const current = round;
    const next = () => {
      const card = autoCard(table);
      if (current !== round || card === null || done) return void (finishing = false);
      if (!shell.blocked) act(() => move(table, card, { kind: 'home', i: suit(card) }));
      setTimeout(next, 90);
    };
    setTimeout(next, 250);
  };
  const finish = () => {
    done = true;
    const mode = level();
    const isBest = client.submitScore(seconds, mode);
    client.over(true, mode);
    persist();
    shell.sound('win');
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(seconds)} · ${t('moves')}: ${moves}`, actions: [{ label: 'again', run: () => start(table.draw) }] });
    }, 500);
  };
  let dragged = false;
  const press = (card: Card) => {
    if (dragged) return;
    const target = bestTarget(table, card);
    if (target && act(() => move(table, card, target))) return;
    shell.sound('bad');
    cards[card].classList.remove('no');
    void cards[card].offsetWidth;
    cards[card].classList.add('no');
  };

  // Dragging. A press without movement stays a click and sends the card to the best place.
  board.addEventListener('pointerdown', (event) => {
    dragged = false;
    const card = cards.indexOf((event.target as Element).closest('.card') as HTMLButtonElement);
    if (card < 0 || cards[card].disabled || done || shell.blocked || event.button) return;
    const picked = pickUp(table, card);
    if (!picked) return;
    const nodes = picked.run.map((c) => cards[c]);
    const origins = nodes.map((node) => node.style.transform);
    const from = { x: event.clientX, y: event.clientY };
    const move_ = (e: PointerEvent) => {
      const dx = e.clientX - from.x;
      const dy = e.clientY - from.y;
      if (!dragged && Math.hypot(dx, dy) < 7) return;
      dragged = true;
      nodes.forEach((node, i) => {
        node.classList.add('held');
        node.style.transform = `translate(${dx}px, ${dy}px) ${origins[i]}`;
        node.style.zIndex = String(100 + i);
      });
    };
    const up = (e: PointerEvent) => {
      window.removeEventListener('pointermove', move_);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      nodes.forEach((node) => node.classList.remove('held'));
      if (!dragged) return;
      const box = board.getBoundingClientRect();
      const column = Math.floor((e.clientX - box.left) / unit);
      const y = e.clientY - box.top;
      const to: Pile | null = y < cardHeight() + unit * 0.07 ? (column >= 3 && column < 7 ? { kind: 'home', i: suit(card) } : null)
        : column >= 0 && column < 7 ? { kind: 'column', i: column } : null;
      if (!to || e.type === 'pointercancel' || !act(() => move(table, card, to))) render();
      setTimeout(() => (dragged = false));
    };
    window.addEventListener('pointermove', move_);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });

  const start = (draw: 1 | 3) => {
    round++;
    shell.hide();
    table = deal(draw, Math.random);
    seconds = moves = 0;
    past = [];
    done = finishing = false;
    client.start();
    persist();
    render();
  };
  shell.button('newGame', 'restart', () => start(table.draw));
  const undo = shell.button('undo', 'undo', () => {
    if (!past.length || done || shell.blocked) return;
    table = JSON.parse(past.pop()!);
    moves++;
    persist();
    render();
  });
  shell.select('difficulty', [{ value: 'easy', text: t('easy') }, { value: 'hard', text: t('hard') }], level(), (value) => start(value === 'easy' ? 1 : 3));
  setInterval(() => {
    if (done || shell.blocked || document.hidden) return;
    seconds++;
    showTime();
    if (seconds % 10 === 0) persist();
  }, 1000);
  new ResizeObserver(() => {
    unit = Math.min(shell.stage.clientWidth / 7, shell.stage.clientHeight / 4.7, 112);
    height = shell.stage.clientHeight;
    board.style.cssText = `width:${unit * 7}px;height:${height}px;--u:${unit}px`;
    render();
  }).observe(shell.stage);
  client.start();
  render();
};
export { css };
export default main;
