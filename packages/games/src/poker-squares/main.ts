import { h, localized, type GameMain } from '@gp/game-sdk';
import { isRed, nameOf, rank, RANKS, suit, SUITS, type Card } from '../cards/deck.ts';
import { gridKeys } from '../grid-keys.ts';
import { deal, handOf, LINES, POINTS, total, type Hand } from './logic.ts';
import css from './style.css?inline';

const WORDS = {
  en: { next: 'Next card', royal: 'Royal flush', straightFlush: 'Straight flush', four: 'Four of a kind', full: 'Full house', flush: 'Flush', straight: 'Straight', three: 'Three of a kind', twoPairs: 'Two pairs', pair: 'Pair', none: '–' },
  zh: { next: '下一张', royal: '皇家同花顺', straightFlush: '同花顺', four: '四条', full: '葫芦', flush: '同花', straight: '顺子', three: '三条', twoPairs: '两对', pair: '一对', none: '–' },
  ja: { next: '次のカード', royal: 'ロイヤルフラッシュ', straightFlush: 'ストレートフラッシュ', four: 'フォーカード', full: 'フルハウス', flush: 'フラッシュ', straight: 'ストレート', three: 'スリーカード', twoPairs: 'ツーペア', pair: 'ワンペア', none: '–' },
  es: { next: 'Siguiente carta', royal: 'Escalera real', straightFlush: 'Escalera de color', four: 'Póker', full: 'Full', flush: 'Color', straight: 'Escalera', three: 'Trío', twoPairs: 'Doble par', pair: 'Par', none: '–' },
  pt: { next: 'Próxima carta', royal: 'Royal flush', straightFlush: 'Straight flush', four: 'Quadra', full: 'Full house', flush: 'Flush', straight: 'Sequência', three: 'Trinca', twoPairs: 'Dois pares', pair: 'Par', none: '–' },
};
interface Save { seed: number; grid: (Card | null)[]; at: number }
const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  const saved = client.save as Save | null;
  const kept = !!saved && Array.isArray(saved.grid) && saved.grid.length === 25 && saved.at < 25;
  let seed = kept ? saved.seed : Math.floor(Math.random() * 1e9);
  let grid: (Card | null)[] = kept ? saved.grid : Array(25).fill(null);
  let at = kept ? saved.at : 0;
  let deck = deal(seed);
  let over = false;
  const fill = (node: HTMLElement, card: Card | null) => {
    node.classList.toggle('red', card !== null && isRed(card));
    node.classList.toggle('card', card !== null);
    node.replaceChildren(...(card === null ? [] : [h('b', {}, RANKS[rank(card)]), h('i', {}, SUITS[suit(card)])]));
  };
  const cells = grid.map((_, i) => h('button', { type: 'button', tabindex: i ? -1 : 0, onclick: () => put(i) }));
  const sums = LINES.map((_, i) => h('small', { class: i < 5 ? 'row' : 'column' }));
  const board = h('div', { class: 'squares' }, ...cells.flatMap((cell, i) => (i % 5 === 4 ? [cell, sums[(i / 5) | 0]] : [cell])), ...sums.slice(5));
  const next = h('div', { class: 'next' });
  const side = h('div', { class: 'side' }, h('span', {}, words.next), next, h('em', {}));
  const help = h('dl', { class: 'help' }, ...(Object.keys(POINTS) as Hand[]).filter((k) => k !== 'none').flatMap((k) => [h('dt', {}, words[k]), h('dd', {}, String(POINTS[k]))]));
  shell.stage.append(h('div', { class: 'poker' }, h('div', { class: 'left' }, side, help), board));
  gridKeys(board, () => cells, () => 5);
  const render = () => {
    cells.forEach((cell, i) => {
      fill(cell, grid[i]);
      cell.setAttribute('aria-label', grid[i] === null ? '–' : nameOf(grid[i]!));
    });
    LINES.forEach((line, i) => {
      const hand = handOf(line.map((x) => grid[x]));
      sums[i].textContent = POINTS[hand] ? String(POINTS[hand]) : '';
      sums[i].title = words[hand];
    });
    fill(next, over ? null : deck[at]);
    side.querySelector('em')!.textContent = `${at}/25`;
    shell.stat('score', total(grid));
    shell.stat('best', client.bests.classic ?? '–');
  };
  const put = (i: number) => {
    if (over || shell.blocked) return;
    if (grid[i] !== null) return shell.sound('bad');
    const before = total(grid);
    grid[i] = deck[at++];
    shell.sound(total(grid) > before ? 'score' : 'tap');
    if (at === 25) {
      over = true;
      const score = total(grid);
      const isBest = client.submitScore(score);
      client.over(true);
      client.store(null);
      const list = LINES.map((line) => handOf(line.map((x) => grid[x]))).filter((x) => x !== 'none').sort((a, b) => POINTS[b] - POINTS[a]);
      setTimeout(() => shell.show({ title: isBest ? t('newBest') : `${t('score')}: ${score}`, detail: `${isBest ? `${t('score')}: ${score} · ` : ''}${list.slice(0, 3).map((x) => words[x]).join(', ')}`, actions: [{ label: 'again', run: start }] }), 900);
    } else client.store({ seed, grid, at });
    render();
  };
  const start = () => {
    shell.hide();
    seed = Math.floor(Math.random() * 1e9);
    deck = deal(seed);
    grid = Array(25).fill(null);
    at = 0;
    over = false;
    client.start();
    render();
  };
  shell.button('newGame', 'restart', start);
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: tall } = shell.stage;
    const wide = w > tall * 1.15;
    const u = Math.min(100, wide ? tall / 7.5 : Math.min(w / 5.75, tall / 9.3), wide ? w / 9 : 100);
    (shell.stage.firstElementChild as HTMLElement).className = `poker ${wide ? 'wide' : ''}`;
    (shell.stage.firstElementChild as HTMLElement).style.setProperty('--u', `${u}px`);
  }).observe(shell.stage);
  client.start();
  render();
};
export { css };
export default main;
