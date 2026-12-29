import { h, localized, type GameMain, type GameModule } from '@gp/game-sdk';
import { isRed, nameOf, rank, RANKS, suit, SUITS, type Card } from './deck.ts';
import base from './hands.css?inline';

export interface Hands { hands: Card[][] }
export interface Middle { card?: Card; down?: boolean; label?: string; id?: string; count?: number }
export interface Action { id: string; label: string; off?: boolean }
export interface View {
  /** One line for each seat. Seat 0 is the player. */
  seats: string[];
  /** The seat whose turn it is. */
  turn?: number;
  middle: Middle[];
  /** Cards of the player that can be tapped now. */
  playable: Card[];
  picked?: Card[];
  actions?: Action[];
  say?: string;
  /** Seats that can be tapped, for example to ask someone. */
  ask?: boolean;
}
export interface Result { won: boolean; score: number; detail: string; title?: string; noBest?: boolean }
export interface HandGame<S extends Hands, W> {
  seats: number;
  words: Record<'en' | 'zh' | 'ja' | 'es' | 'pt', W>;
  /** `before` is the last deal of the same match. */
  deal(random: () => number): S;
  view(state: S, words: W, names: string[]): View;
  /** Something the player did: the number of a card, or the id of a button, a pile or `seat1`. */
  act(state: S, what: number | string): boolean;
  /** True when the player has to do something. */
  mine(state: S): boolean;
  /** One step of the computer or of the table. */
  think(state: S, random: () => number): void;
  result(state: S, words: W, names: string[]): Result | null;
  /** Pause before a step in milliseconds. */
  pace?(state: S): number;
}
const NAMES = {
  en: ['You', 'Mia', 'Leo', 'Ana'], zh: ['你', '米娅', '里奥', '安娜'], ja: ['あなた', 'ミア', 'レオ', 'アナ'], es: ['Tú', 'Mía', 'Leo', 'Ana'], pt: ['Você', 'Mia', 'Leo', 'Ana'],
};
/** By suit with the colors taking turns, low to high. */
export const sorted = (cards: Card[], byRank = false, high = (r: number) => (r + 12) % 13): Card[] => [...cards].sort((a, b) => {
  const s = [0, 1, 3, 2];
  return byRank ? high(rank(a)) - high(rank(b)) || suit(a) - suit(b) : s[suit(a)] - s[suit(b)] || high(rank(a)) - high(rank(b));
});
export const face = (card: Card, extra: Record<string, unknown> = {}, tag: 'button' | 'div' = 'button'): HTMLElement => h(tag, { ...(tag === 'button' ? { type: 'button' } : {}), class: isRed(card) ? 'card red' : 'card', 'aria-label': nameOf(card), ...extra }, h('b', {}, RANKS[rank(card)]), h('i', {}, SUITS[suit(card)]), h('span', {}, SUITS[suit(card)]));

/** A table for card games against the computer: seats on top, the middle, and the player's hand below. */
export function hands<S extends Hands, W>(game: HandGame<S, W>, css: string): Required<GameModule> {
  const main: GameMain = (shell) => {
    const { t, client } = shell;
    const words = localized(client.locale, game.words) as W;
    const names = localized(client.locale, NAMES);
    const saved = client.save as { v: 1; state: S } | null;
    let state = saved?.v === 1 && Array.isArray(saved.state?.hands) && saved.state.hands.length === game.seats ? saved.state : game.deal(Math.random);
    let over = false;
    let timer = 0;
    let width = 0;
    const seats = h('div', { class: 'seats' });
    const middle = h('div', { class: 'middle' });
    const say = h('p', { class: 'say', 'aria-live': 'polite' });
    const actions = h('div', { class: 'actions' });
    const hand = h('div', { class: 'hand' });
    const table = h('div', { class: 'hands' }, seats, middle, say, actions, hand);
    shell.stage.append(table);

    const tap = (what: number | string, node: HTMLElement) => {
      if (over || shell.blocked) return;
      if (game.mine(state) && game.act(state, what)) {
        shell.sound('move');
        next();
        return;
      }
      shell.sound('bad');
      node.classList.remove('no');
      void node.offsetWidth;
      node.classList.add('no');
    };
    const render = () => {
      const view = game.view(state, words, names);
      seats.replaceChildren(...state.hands.slice(1).map((cards, i) => {
        const node = h(view.ask ? 'button' : 'div', { class: `seat ${view.turn === i + 1 ? 'on' : ''} ${view.ask ? 'ask' : ''}`, ...(view.ask ? { type: 'button' } : {}) },
          h('strong', {}, names[i + 1]), h('span', { class: 'backs' }, ...Array.from({ length: Math.min(cards.length, 13) }, () => h('i'))), h('small', {}, `${cards.length} ${view.seats[i + 1]}`));
        if (view.ask) node.onclick = () => tap(`seat${i + 1}`, node);
        return node;
      }));
      middle.replaceChildren(...view.middle.map((one) => {
        const act = one.id ? { onclick: (e: Event) => tap(one.id!, e.currentTarget as HTMLElement) } : {};
        const node = one.card !== undefined && !one.down ? face(one.card, act, one.id ? 'button' : 'div') : h(one.id ? 'button' : 'div', { class: one.down ? 'card down' : 'card none', ...(one.id ? { type: 'button', 'aria-label': one.label ?? one.id } : {}), ...act }, one.count === undefined ? '' : String(one.count));
        return h('div', { class: 'spot' }, node, h('small', {}, one.label ?? ''));
      }));
      say.textContent = view.say ?? '';
      actions.replaceChildren(...(view.actions ?? []).map((a) => h('button', { type: 'button', class: 'gp-tool', disabled: !!a.off, onclick: (e: Event) => tap(a.id, e.currentTarget as HTMLElement) }, a.label)));
      const mine = game.mine(state) && !over;
      const cards = state.hands[0];
      // A long hand is laid out in two rows on a narrow screen.
      const rows = cards.length > 9 && width < 620 ? 2 : 1;
      const per = Math.ceil(cards.length / rows);
      hand.replaceChildren(...Array.from({ length: rows }, (_, r) => h('div', { class: 'row' }, ...cards.slice(r * per, r * per + per).map((card) => {
        const open = mine && view.playable.includes(card);
        return face(card, { 'data-open': open ? '1' : '0', class: `${isRed(card) ? 'card red' : 'card'} ${mine && !open ? 'dim' : ''} ${view.picked?.includes(card) ? 'picked' : ''}`, onclick: (e: Event) => tap(card, e.currentTarget as HTMLElement) });
      }))));
      hand.style.setProperty('--n', String(Math.max(per, 5)));
      const best = client.bests.classic;
      shell.stat('best', best === undefined ? '–' : best);
      shell.stat('you', view.seats[0]);
    };
    const next = () => {
      clearTimeout(timer);
      const result = game.result(state, words, names);
      render();
      if (result) {
        over = true;
        client.store(null);
        const isBest = !result.noBest && client.submitScore(result.score);
        client.over(result.won);
        shell.sound(result.won ? 'win' : 'lose');
        timer = window.setTimeout(() => shell.show({ title: result.title ?? t(isBest ? 'newBest' : result.won ? 'win' : 'lose'), detail: result.detail, actions: [{ label: 'again', run: start }] }), 900);
        return;
      }
      client.store({ v: 1, state });
      if (game.mine(state)) return;
      const wait = () => {
        timer = window.setTimeout(() => {
          if (shell.blocked || document.hidden) return wait();
          game.think(state, Math.random);
          shell.sound('tap');
          next();
        }, game.pace?.(state) ?? 700);
      };
      wait();
    };
    const start = () => {
      shell.hide();
      over = false;
      state = game.deal(Math.random);
      client.start();
      next();
    };
    shell.button('newGame', 'restart', start);
    new ResizeObserver(() => {
      width = shell.stage.clientWidth;
      const tall = shell.stage.clientHeight;
      table.style.cssText = `width:${Math.min(width, 900)}px;height:${Math.min(tall, 660)}px;--u:${Math.max(44, Math.min(84, width / 7.4, tall / 7.2))}px`;
      render();
    }).observe(shell.stage);
    client.start();
    next();
  };
  return { default: main, css: base + css };
}
