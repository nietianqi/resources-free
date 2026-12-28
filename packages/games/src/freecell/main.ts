import { formatTime, h, localized, type GameMain } from '@gp/game-sdk';
import { anyMove, bestPlace, isRed, isTable, isWon, move, pickUp, rank, sendHome, solvableDeal, solve, suit, type Card, type Place, type Table } from './logic.ts';
import css from './style.css?inline';

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const WORDS = {
  en: { stuck: 'No move left', stuckDetail: 'Take back a few moves and try another way.', lost: 'No way found', lostDetail: 'From here I see no way to the end. Take back a few moves.' },
  zh: { stuck: '没有可走的牌了', stuckDetail: '撤销几步，换一条路试试。', lost: '没有找到解法', lostDetail: '从当前局面找不到通关的走法，请撤销几步。' },
  ja: { stuck: '動かせるカードがありません', stuckDetail: '何手か戻して、別の道を試しましょう。', lost: '解き方が見つかりません', lostDetail: 'この状態からクリアする手順が見つかりません。何手か戻してください。' },
  es: { stuck: 'No quedan jugadas', stuckDetail: 'Deshaz algunas jugadas y prueba otro camino.', lost: 'No encontré salida', lostDetail: 'Desde aquí no veo cómo terminar. Deshaz algunas jugadas.' },
  pt: { stuck: 'Não há mais jogadas', stuckDetail: 'Desfaça algumas jogadas e tente outro caminho.', lost: 'Nenhuma saída encontrada', lostDetail: 'Daqui não vejo como terminar. Desfaça algumas jogadas.' },
};
type Step = { card: Card; to: Place };
interface Save { table: Table; seconds: number; moves: number }

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  const saved = client.save as Save | null;
  const kept = isTable(saved?.table);
  let table: Table = kept ? saved!.table : solvableDeal(Math.random);
  let seconds = kept ? Number(saved!.seconds) || 0 : 0;
  let moves = kept ? Number(saved!.moves) || 0 : 0;
  let past: string[] = [];
  /** The next step from every table on a way to the end that a hint has found. */
  const plan = new Map<string, Step>();
  let advice: Step | null = null;
  let over = false;
  let round = 0;

  const cards = Array.from({ length: 52 }, (_, card) => h('button', { type: 'button', class: isRed(card) ? 'card red' : 'card', onclick: () => press(card) }, h('b', {}, RANKS[rank(card)]), h('i', {}, SUITS[suit(card)]), h('span', {}, SUITS[suit(card)])));
  const columns = Array.from({ length: 8 }, () => h('div', { class: 'slot', 'aria-hidden': 'true' }));
  const free = Array.from({ length: 4 }, () => h('div', { class: 'slot free', 'aria-hidden': 'true' }));
  const home = SUITS.map((s) => h('div', { class: 'slot home', role: 'img' }, s));
  const board = h('div', { class: 'freecell' }, ...columns, ...free, ...home, ...cards);
  shell.stage.append(board);

  let unit = 0;
  let height = 0;
  const cardHeight = () => unit * 1.36;
  const top = () => unit * 1.52;
  const homeX = (at: number) => unit * (4 + at);
  const place = (node: HTMLElement, x: number, y: number, z: number) => {
    node.style.transform = `translate(${x}px, ${y}px)`;
    node.style.zIndex = String(z);
  };
  const showTime = () => {
    shell.stat('time', formatTime(seconds));
    const best = client.bests.classic;
    shell.stat('best', best === undefined ? '–' : formatTime(best));
  };
  const render = () => {
    columns.forEach((node, i) => place(node, unit * i, top(), 0));
    free.forEach((node, i) => place(node, unit * i, 0, 0));
    home.forEach((node, i) => {
      place(node, homeX(i), 0, 0);
      node.setAttribute('aria-label', `${SUITS[i]} ${table.home[i]}/13`);
    });
    const show = (card: Card, x: number, y: number, z: number, open: boolean) => {
      cards[card].disabled = !open;
      cards[card].classList.toggle('stuck', !open);
      place(cards[card], x, y, z);
    };
    table.columns.forEach((list, i) => {
      const room = height - top() - cardHeight() - 2;
      const step = Math.min(unit * 0.42, room / Math.max(1, list.length - 1));
      list.forEach((card, z) => show(card, unit * i, top() + z * step, z + 1, !!pickUp(table, card)));
    });
    table.cells.forEach((card, i) => { if (card !== null) show(card, unit * i, 0, 1, true); });
    table.home.forEach((count, s) => { for (let i = 0; i < count; i++) { show(s * 13 + i, homeX(s), 0, i + 1, false); cards[s * 13 + i].classList.remove('stuck'); } });
    cards.forEach((node, card) => node.setAttribute('aria-label', `${RANKS[rank(card)]}${SUITS[suit(card)]}`));
    undo.disabled = !past.length || over;
    shell.stat('goal', `${table.home.reduce((a, b) => a + b, 0)}/52`);
    shell.stat('moves', moves);
    showTime();
  };
  const persist = () => client.store(over ? null : { table, seconds, moves });
  const act = (change: () => boolean): boolean => {
    if (over || shell.blocked) return false;
    const before = JSON.stringify(table);
    const count = table.home.reduce((a, b) => a + b, 0);
    if (!change()) return false;
    sendHome(table);
    advice = null;
    past.push(before);
    if (past.length > 400) past.shift();
    moves++;
    shell.sound(table.home.reduce((a, b) => a + b, 0) > count ? 'score' : 'move');
    if (isWon(table)) finish();
    else persist();
    render();
    if (!over && !anyMove(table)) shell.show({ title: words.stuck, detail: words.stuckDetail, actions: [{ label: 'undo', run: back }, { label: 'newGame', run: start }] });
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
    const isBest = client.submitScore(seconds);
    client.over(true);
    persist();
    shell.sound('win');
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(seconds)} · ${t('moves')}: ${moves}`, actions: [{ label: 'again', run: start }] });
    }, 600);
  };
  let dragged = false;
  const press = (card: Card) => {
    if (dragged) return;
    // A tap on the card of the last hint follows the hint.
    const to = advice?.card === card ? advice.to : bestPlace(table, card);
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
      const at = Math.floor((e.clientX - box.left) / unit);
      const upper = e.clientY - box.top < cardHeight() * 1.05;
      const to: Place = !upper ? { kind: 'column', at } : at < 4 ? { kind: 'cell', at } : { kind: 'home', at: suit(card) };
      if (at < 0 || at > 7 || e.type === 'pointercancel' || !act(() => move(table, card, to))) render();
      setTimeout(() => (dragged = false));
    };
    window.addEventListener('pointermove', follow);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });

  const start = () => {
    round++;
    shell.hide();
    table = solvableDeal(Math.random);
    sendHome(table);
    seconds = moves = 0;
    past = [];
    plan.clear();
    advice = null;
    over = false;
    client.start();
    persist();
    render();
  };
  shell.button('newGame', 'restart', start);
  const back = () => {
    if (!past.length || over || shell.blocked) return;
    table = JSON.parse(past.pop()!);
    advice = null;
    moves++;
    persist();
    render();
  };
  const undo = shell.button('undo', 'undo', back);
  shell.tools.append(h('button', { type: 'button', class: 'gp-tool', onclick: () => {
    if (over || shell.blocked) return;
    if (!plan.has(JSON.stringify(table))) {
      const ahead: Table = structuredClone(table);
      for (const step of solve(table) ?? []) {
        plan.set(JSON.stringify(ahead), step);
        move(ahead, step.card, step.to);
        sendHome(ahead);
      }
    }
    advice = plan.get(JSON.stringify(table)) ?? null;
    if (!advice) {
      shell.sound('bad');
      return shell.show({ title: words.lost, detail: words.lostDetail, actions: [{ label: 'resume', run: () => {} }] });
    }
    const { card, to } = advice;
    const target = to.kind === 'cell' ? free[to.at] : to.kind === 'home' ? (table.home[to.at] ? cards[to.at * 13 + table.home[to.at] - 1] : home[to.at]) : table.columns[to.at].length ? cards[table.columns[to.at].at(-1)!] : columns[to.at];
    for (const [node, name] of [[cards[card], 'shine'], [target, 'aim']] as const) {
      node.classList.remove(name);
      void node.offsetWidth;
      node.classList.add(name);
    }
  } }, t('hint')));
  setInterval(() => {
    if (over || shell.blocked || document.hidden) return;
    seconds++;
    showTime();
    if (seconds % 10 === 0) persist();
  }, 1000);
  new ResizeObserver(() => {
    unit = Math.min(shell.stage.clientWidth / 8, shell.stage.clientHeight / 6, 96);
    height = Math.min(shell.stage.clientHeight, unit * 10);
    board.style.cssText = `width:${unit * 8}px;height:${height}px;--u:${unit}px`;
    render();
  }).observe(shell.stage);
  client.start();
  if (!kept) sendHome(table);
  render();
};
export { css };
export default main;
