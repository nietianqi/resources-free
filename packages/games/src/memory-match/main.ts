import { h, type GameMain } from '@gp/game-sdk';
import { deal, flip, type Card } from './logic.ts';
import css from './style.css?inline';

const LEVELS = { easy: [4, 3], medium: [5, 4], hard: [6, 5] } as const;
type Level = keyof typeof LEVELS;

const SYMBOLS = [
  '<circle cx="20" cy="20" r="16" fill="#e63950"/>',
  '<circle cx="20" cy="20" r="12" fill="none" stroke="#1f7ad1" stroke-width="8"/>',
  '<rect x="5" y="5" width="30" height="30" rx="4" fill="#f0a500"/>',
  '<path d="M20 2 36 20 20 38 4 20z" fill="#7b3fc4"/>',
  '<path d="M20 4 38 35H2z" fill="#1d9a6c"/>',
  '<path d="m20 2 5.300 11.500L38 15l-9.400 8.500L31 36l-11-6.300L9 36l2.400-12.500L2 15l12.700-1.500z" fill="#f2b705"/>',
  '<path d="M20 36C2 24 2 14 5.500 9.500 10 4 17 6 20 12c3-6 10-8 14.500-2.500C38 14 38 24 20 36z" fill="#ff4f79"/>',
  '<path d="M14 3h12v11h11v12H26v11H14V26H3V14h11z" fill="#00889b"/>',
  '<path d="M27 4a17 17 0 1 0 9 24A15 15 0 0 1 27 4z" fill="#3f51b5"/>',
  '<path d="M20 2c8 11 13 16 13 23a13 13 0 0 1-26 0C7 18 12 13 20 2z" fill="#2aa7e0"/>',
  '<path d="M24 1 6 23h11l-3 16 20-23H22z" fill="#ff8a00"/>',
  '<path d="M11 4h18l9 16-9 16H11L2 20z" fill="#5a8f29"/>',
  '<path d="M4 33a16 16 0 0 1 32 0" fill="none" stroke="#e63950" stroke-width="7"/><path d="M13 33a7 7 0 0 1 14 0" fill="none" stroke="#1f7ad1" stroke-width="7"/>',
  '<path d="M6 3h28L24 20l10 17H6l10-17z" fill="#9c4a1a"/>',
  '<g fill="#d64fa3"><circle cx="20" cy="10" r="8.500"/><circle cx="30" cy="20" r="8.500"/><circle cx="20" cy="30" r="8.500"/><circle cx="10" cy="20" r="8.500"/></g><circle cx="20" cy="20" r="6" fill="#ffd23f"/>',
];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  let level: Level = 'easy';
  let cards: Card[] = [];
  let nodes: HTMLButtonElement[] = [];
  let turns = 0;
  let hiding: { pair: [number, number]; timer: number } | null = null;
  const board = h('div', { class: 'memory' });
  shell.stage.append(board);

  const render = () => {
    nodes.forEach((node, i) => {
      const { up, matched, symbol } = cards[i];
      const shown = up || matched;
      node.className = `${shown ? 'up' : ''} ${matched ? 'matched' : ''}`.trim();
      node.setAttribute('aria-label', `${i + 1}: ${shown ? `#${symbol + 1}` : '?'}`);
    });
    shell.stat('moves', turns);
    shell.stat('best', client.bests[level] ?? '–');
  };
  const hide = () => {
    if (!hiding) return;
    clearTimeout(hiding.timer);
    for (const i of hiding.pair) cards[i].up = false;
    hiding = null;
  };
  const choose = (i: number) => {
    if (shell.blocked || cards[i].matched || (cards[i].up && !hiding)) return;
    hide(); // a quick player does not have to wait for the last pair to turn back
    const result = flip(cards, i);
    shell.sound('tap');
    if (result) {
      turns++;
      if (result.match) shell.sound('score');
      else
        hiding = {
          pair: result.pair,
          timer: window.setTimeout(() => {
            hide();
            render();
          }, 900),
        };
    }
    render();
    if (cards.every((c) => c.matched)) {
      const isBest = client.submitScore(turns, level);
      client.over(true, level);
      shell.sound('win');
      render();
      setTimeout(() => shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('moves')}: ${turns}`, actions: [{ label: 'again', run: start }] }), 500);
    }
  };
  const start = () => {
    shell.hide();
    hide();
    let [w, rows]: readonly [number, number] = LEVELS[level];
    if (shell.stage.clientHeight > shell.stage.clientWidth) [w, rows] = [rows, w];
    cards = deal((w * rows) / 2, Math.random);
    turns = 0;
    board.style.cssText = `--w:${w};--h:${rows}`;
    nodes = cards.map((card, i) => {
      const node = h('button', { type: 'button', onclick: () => choose(i) }, h('span', {}, h('i')));
      node.firstElementChild!.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 40 40" aria-hidden="true">${SYMBOLS[card.symbol]}</svg>`);
      return node;
    });
    board.replaceChildren(...nodes);
    client.start();
    render();
  };
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', (Object.keys(LEVELS) as Level[]).map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    start();
  });
  start();
};
export { css };
export default main;
