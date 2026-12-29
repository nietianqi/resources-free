import type { HandGame } from '../cards/hands.ts';
import { sorted } from '../cards/hands.ts';
import { rank, shuffled, type Card } from '../cards/deck.ts';

/** Three is the lowest rank and two the highest. */
export const power = (card: Card): number => (rank(card) + 11) % 13;
export interface State { hands: Card[][]; pile: Card[]; last: number; turn: number; out: number[]; picked: Card[]; passed: boolean[]; wins: number }
export function beats(s: State, cards: Card[]): boolean {
  if (!cards.length || cards.some((c) => rank(c) !== rank(cards[0]))) return false;
  return !s.pile.length || (cards.length === s.pile.length && power(cards[0]) > power(s.pile[0]));
}
function advance(s: State): void {
  for (let i = 1; i <= 4; i++) {
    const seat = (s.turn + i) % 4;
    // Everybody else has passed or is out: the table is cleared.
    if (seat === s.last || (i === 4 && s.pile.length)) {
      s.pile = [];
      s.passed = [false, false, false, false];
      s.turn = seat;
      while (s.out.includes(s.turn) && s.out.length < 4) s.turn = (s.turn + 1) % 4;
      return;
    }
    if (!s.out.includes(seat) && !s.passed[seat]) {
      s.turn = seat;
      return;
    }
  }
}
export function lay(s: State, cards: Card[]): boolean {
  if (!beats(s, cards)) return false;
  s.hands[s.turn] = s.hands[s.turn].filter((c) => !cards.includes(c));
  s.pile = cards;
  s.last = s.turn;
  if (!s.hands[s.turn].length) s.out.push(s.turn);
  if (s.out.length === 3) s.out.push([0, 1, 2, 3].find((i) => !s.out.includes(i))!);
  else advance(s);
  s.picked = [];
  return true;
}
const groups = (hand: Card[]) => [...new Set(hand.map(rank))].map((r) => hand.filter((c) => rank(c) === r));
export function options(s: State, seat: number): Card[][] {
  const all = groups(s.hands[seat]);
  return s.pile.length ? all.filter((g) => g.length >= s.pile.length).map((g) => g.slice(0, s.pile.length)).filter((g) => beats(s, g)) : all;
}
export const game: HandGame<State, { lead: string; beat: string; lay: string; pass: string; ranks: string[]; order: string }> = {
  seats: 4,
  words: {
    en: { lead: 'Lead any number of cards of one rank', beat: 'Play {n} of one rank that are higher, or pass', lay: 'Play', pass: 'Pass', ranks: ['President', 'Vice', 'Worker', 'Last'], order: 'Order' },
    zh: { lead: '由你领出：可以出任意张同点数的牌', beat: '出 {n} 张更大的同点数牌，或者不要', lay: '出牌', pass: '不要', ranks: ['头游', '二游', '三游', '末游'], order: '名次' },
    ja: { lead: '同じ数字を好きな枚数出せます', beat: 'もっと強い同じ数字を{n}枚出すか、パス', lay: '出す', pass: 'パス', ranks: ['大富豪', '富豪', '貧民', '大貧民'], order: '順位' },
    es: { lead: 'Sal con las cartas de un mismo número que quieras', beat: 'Juega {n} de un número más alto o pasa', lay: 'Jugar', pass: 'Pasar', ranks: ['Presidente', 'Vice', 'Obrero', 'Último'], order: 'Orden' },
    pt: { lead: 'Abra com quantas cartas de um mesmo número quiser', beat: 'Jogue {n} de um número mais alto ou passe', lay: 'Jogar', pass: 'Passar', ranks: ['Presidente', 'Vice', 'Operário', 'Último'], order: 'Ordem' },
  },
  deal(random) {
    const deck = shuffled(random);
    const hands = Array.from({ length: 4 }, () => sorted(deck.splice(0, 13), true, (r) => (r + 11) % 13));
    // The three of clubs begins.
    return { hands, pile: [], last: -1, turn: hands.findIndex((x) => x.includes(41)), out: [], picked: [], passed: [false, false, false, false], wins: 0 };
  },
  mine: (s) => s.turn === 0 && s.out.length < 4,
  view(s, w) {
    const place = (i: number) => (s.out.includes(i) ? w.ranks[s.out.indexOf(i)] : s.passed[i] ? w.pass : '');
    const good = options(s, 0).flatMap((g) => s.hands[0].filter((c) => rank(c) === rank(g[0])));
    return {
      seats: s.hands.map((x, i) => place(i) || (i ? '' : `${x.length}`)), turn: s.turn,
      middle: s.pile.length ? s.pile.map((card) => ({ card })) : [{}],
      playable: good, picked: s.picked,
      say: s.turn ? '' : s.pile.length ? w.beat.replace('{n}', String(s.pile.length)) : w.lead,
      actions: s.turn === 0 && s.out.length < 4 ? [{ id: 'lay', label: w.lay, off: !beats(s, s.picked) }, { id: 'pass', label: w.pass, off: !s.pile.length }] : [],
    };
  },
  act(s, what) {
    if (typeof what === 'number') {
      if (s.picked.includes(what)) s.picked = s.picked.filter((c) => c !== what);
      else if (!s.picked.length || rank(s.picked[0]) !== rank(what)) {
        // The first tap picks as many as are needed.
        const same = s.hands[0].filter((c) => rank(c) === rank(what));
        if (s.pile.length && (same.length < s.pile.length || power(what) <= power(s.pile[0]))) return false;
        s.picked = s.pile.length ? [what, ...same.filter((c) => c !== what)].slice(0, s.pile.length) : same;
      } else s.picked.push(what);
      return true;
    }
    if (what === 'lay') return lay(s, s.picked);
    if (what !== 'pass' || !s.pile.length) return false;
    s.passed[0] = true;
    s.picked = [];
    advance(s);
    return true;
  },
  think(s) {
    const can = options(s, s.turn).sort((a, b) => power(a[0]) - power(b[0]));
    // Do not break up larger groups or spend a two early.
    const whole = can.filter((g) => groups(s.hands[s.turn]).find((x) => rank(x[0]) === rank(g[0]))!.length === g.length);
    const pick = whole[0] ?? can[0];
    const few = Math.min(...s.hands.filter((x) => x.length).map((x) => x.length)) < 5;
    if (pick && (!s.pile.length || few || (power(pick[0]) < 11 && whole.length > 0) || s.hands[s.turn].length < 7)) {
      lay(s, pick);
      return;
    }
    s.passed[s.turn] = true;
    advance(s);
  },
  result(s, w, names) {
    if (s.out.length < 4) return null;
    return { won: s.out[0] === 0, score: s.out.indexOf(0) + 1, title: w.ranks[s.out.indexOf(0)], detail: `${w.order}: ${s.out.map((i) => names[i]).join(' · ')}` };
  },
};
