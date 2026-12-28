import { formatTime, h, type GameMain } from '@gp/game-sdk';
import { bestTarget, canDeal, deal, dealRow, hint, isTable, isWon, move, pickUp, rank, suit, type Card, type Suits, type Table } from './logic.ts';
import css from './style.css?inline';

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const MODES = { easy: 1, medium: 2, hard: 4 } as const;
type Level = keyof typeof MODES;
interface Save { table: Table; seconds: number; moves: number }

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as Save | null;
  const kept = isTable(saved?.table);
  let table: Table = kept ? saved!.table : deal(1, Math.random);
  let seconds = kept ? Number(saved!.seconds) || 0 : 0;
  let moves = kept ? Number(saved!.moves) || 0 : 0;
  let past: string[] = [];
  let over = false;
  let round = 0;
  const level = (): Level => (table.suits === 1 ? 'easy' : table.suits === 2 ? 'medium' : 'hard');

  const cards = Array.from({ length: 104 }, (_, card) => h('button', { type: 'button', class: 'card', onclick: () => press(card) }, h('b', {}, RANKS[rank(card)]), h('i'), h('span')));
  const columns = Array.from({ length: 10 }, () => h('div', { class: 'slot', 'aria-hidden': 'true' }));
  const stock = h('button', { type: 'button', class: 'stock', onclick: () => act(() => dealRow(table)) || refuse(stock) });
  const done = h('div', { class: 'done', role: 'img' });
  const board = h('div', { class: 'spider' }, ...columns, ...cards, done, stock);
  shell.stage.append(board);

  let unit = 0;
  let height = 0;
  const cardHeight = () => unit * 1.36;
  const top = () => unit * 1.05;
  const place = (node: HTMLElement, x: number, y: number, z: number) => {
    node.style.transform = `translate(${x}px, ${y}px)`;
    node.style.zIndex = String(z);
  };
  const paint = () => cards.forEach((node, card) => {
    const s = suit(card, table.suits);
    node.classList.toggle('red', s === 1 || s === 2);
    node.children[1].textContent = node.children[2].textContent = SUITS[s];
  });
  const showTime = () => {
    shell.stat('time', formatTime(seconds));
    const best = client.bests[level()];
    shell.stat('best', best === undefined ? '–' : formatTime(best));
  };
  const render = () => {
    const seen = new Set<Card>();
    table.columns.forEach(({ cards: list, hidden }, i) => {
      place(columns[i], unit * i, top(), 0);
      const open = Math.max(0, list.length - 1 - hidden);
      const room = height - top() - cardHeight() - 2;
      const step = Math.min(unit * 0.5, room / Math.max(1, open + hidden * 0.4));
      list.forEach((card, z) => {
        const node = cards[card];
        const up = z >= hidden;
        seen.add(card);
        node.hidden = false;
        node.classList.toggle('down', !up);
        node.classList.toggle('stuck', up && !pickUp(table, card));
        node.disabled = !up;
        node.setAttribute('aria-label', up ? `${RANKS[rank(card)]}${SUITS[suit(card, table.suits)]}` : '?');
        place(node, unit * i, top() + Math.min(z, hidden) * step * 0.4 + Math.max(0, z - hidden) * step, z + 1);
      });
    });
    cards.forEach((node, card) => {
      if (!seen.has(card)) node.hidden = true;
    });
    stock.textContent = String(table.stock.length / 10);
    stock.setAttribute('aria-label', `${t('next')}: ${table.stock.length / 10}`);
    stock.classList.toggle('empty', !table.stock.length);
    stock.classList.toggle('shut', !canDeal(table));
    done.replaceChildren(...Array.from({ length: 8 }, (_, i) => {
      const king = table.done[i];
      return h('span', { class: king === undefined ? '' : [1, 2].includes(suit(king, table.suits)) ? 'full red' : 'full' }, king === undefined ? '' : `K${SUITS[suit(king, table.suits)]}`);
    }));
    done.setAttribute('aria-label', `${table.done.length}/8`);
    undo.disabled = !past.length || over;
    shell.stat('goal', `${table.done.length}/8`);
    shell.stat('moves', moves);
    showTime();
  };
  const persist = () => client.store(over ? null : { table, seconds, moves });
  const act = (change: () => boolean): boolean => {
    if (over || shell.blocked) return false;
    const before = JSON.stringify(table);
    const runs = table.done.length;
    if (!change()) return false;
    past.push(before);
    if (past.length > 400) past.shift();
    moves++;
    shell.sound(table.done.length > runs ? 'bonus' : 'move');
    if (isWon(table)) finish();
    else persist();
    render();
    return true;
  };
  const refuse = (node: HTMLElement) => {
    if (over || shell.blocked) return;
    shell.sound('bad');
    node.classList.remove('no');
    void node.offsetWidth;
    node.classList.add('no');
  };
  const finish = () => {
    over = true;
    const mode = level();
    const isBest = client.submitScore(seconds, mode);
    client.over(true, mode);
    persist();
    shell.sound('win');
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(seconds)} · ${t('moves')}: ${moves}`, actions: [{ label: 'again', run: () => start(table.suits) }] });
    }, 600);
  };
  let dragged = false;
  const press = (card: Card) => {
    if (dragged) return;
    const to = bestTarget(table, card);
    if (to === null || !act(() => move(table, card, to))) refuse(cards[card]);
  };

  // Dragging. A press without movement stays a click and sends the cards to the best place.
  board.addEventListener('pointerdown', (event) => {
    dragged = false;
    const card = cards.indexOf((event.target as Element).closest('.card') as HTMLButtonElement);
    if (card < 0 || cards[card].disabled || over || shell.blocked || event.button) return;
    const picked = pickUp(table, card);
    if (!picked) return;
    const nodes = picked.run.map((c) => cards[c]);
    const origins = nodes.map((node) => node.style.transform);
    const from = { x: event.clientX, y: event.clientY };
    const follow = (e: PointerEvent) => {
      const dx = e.clientX - from.x;
      const dy = e.clientY - from.y;
      if (!dragged && Math.hypot(dx, dy) < 7) return;
      dragged = true;
      nodes.forEach((node, i) => {
        node.classList.add('held');
        node.style.transform = `translate(${dx}px, ${dy}px) ${origins[i]}`;
        node.style.zIndex = String(200 + i);
      });
    };
    const up = (e: PointerEvent) => {
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      nodes.forEach((node) => node.classList.remove('held'));
      if (!dragged) return;
      const box = board.getBoundingClientRect();
      const to = Math.floor((e.clientX - box.left) / unit);
      if (to < 0 || to > 9 || e.type === 'pointercancel' || !act(() => move(table, card, to))) render();
      setTimeout(() => (dragged = false));
    };
    window.addEventListener('pointermove', follow);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });

  const start = (suits: Suits) => {
    round++;
    shell.hide();
    table = deal(suits, Math.random);
    seconds = moves = 0;
    past = [];
    over = false;
    client.start();
    persist();
    paint();
    render();
  };
  shell.button('newGame', 'restart', () => start(table.suits));
  const undo = shell.button('undo', 'undo', () => {
    if (!past.length || over || shell.blocked) return;
    table = JSON.parse(past.pop()!);
    moves++;
    persist();
    render();
  });
  shell.tools.append(h('button', { type: 'button', class: 'gp-tool', onclick: () => {
    if (over || shell.blocked) return;
    const found = hint(table);
    const nodes = found ? [cards[found.card], table.columns[found.to].cards.length ? cards[table.columns[found.to].cards.at(-1)!] : columns[found.to]] : canDeal(table) ? [stock] : [];
    if (!nodes.length) return shell.sound('bad');
    for (const node of nodes) {
      node.classList.remove('shine');
      void node.offsetWidth;
      node.classList.add('shine');
    }
  } }, t('hint')));
  shell.select('difficulty', (Object.keys(MODES) as Level[]).map((value) => ({ value, text: `${t(value)} · ${SUITS.slice(0, MODES[value]).join('')}` })), level(), (value) => start(MODES[value as Level]));
  setInterval(() => {
    if (over || shell.blocked || document.hidden) return;
    seconds++;
    showTime();
    if (seconds % 10 === 0) persist();
  }, 1000);
  new ResizeObserver(() => {
    unit = Math.min(shell.stage.clientWidth / 10, shell.stage.clientHeight / 5, 92);
    height = Math.min(shell.stage.clientHeight, unit * 11);
    board.style.cssText = `width:${unit * 10}px;height:${height}px;--u:${unit}px`;
    render();
  }).observe(shell.stage);
  client.start();
  paint();
  render();
};
export { css };
export default main;
