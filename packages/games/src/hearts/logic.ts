import type { HandGame } from '../cards/hands.ts';
import { sorted } from '../cards/hands.ts';
import { shuffled, suit, type Card } from '../cards/deck.ts';
import { follow, height, taker, type Trick } from '../cards/tricks.ts';

const QUEEN = 11;
const TWO_OF_CLUBS = 40;
export const END = 50;
export interface State { hands: Card[][]; trick: Trick; won: Card[][]; points: number[]; turn: number; broken: boolean; round: number; passing: boolean; picked: Card[]; deck: number }
export const cost = (card: Card): number => (card === QUEEN ? 13 : suit(card) === 1 ? 1 : 0);
export function legal(s: State, seat: number): Card[] {
  const hand = s.hands[seat];
  const first = hand.length === 13 || s.won.every((w) => !w.length);
  if (!s.trick.cards.length) {
    if (hand.includes(TWO_OF_CLUBS)) return [TWO_OF_CLUBS];
    const free = hand.filter((c) => suit(c) !== 1);
    return s.broken || !free.length ? hand : free;
  }
  const can = follow(hand, s.trick);
  const clean = can.filter((c) => !cost(c));
  // No points on the first trick.
  return first && clean.length ? clean : can;
}
function begin(s: State, random: () => number): void {
  const deck = shuffled(random);
  s.hands = Array.from({ length: 4 }, () => sorted(deck.splice(0, 13)));
  s.won = [[], [], [], []];
  s.trick = { cards: [] };
  s.broken = false;
  s.picked = [];
  // To the left, to the right, across, and every fourth deal nobody passes.
  s.passing = s.round % 4 !== 3;
  s.turn = s.hands.findIndex((x) => x.includes(TWO_OF_CLUBS));
}
/** The three cards the computer would rather not keep. */
export function giveAway(hand: Card[]): Card[] {
  const spades = hand.filter((c) => suit(c) === 0).length;
  const risk = (c: Card) => (c === QUEEN ? (spades < 5 ? 40 : 0) : suit(c) === 0 && height(c) > 10 ? (spades < 5 ? 30 : 0) : suit(c) === 1 ? 10 + height(c) : height(c) + (4 - Math.min(4, hand.filter((x) => suit(x) === suit(c)).length)) * 2);
  return [...hand].sort((a, b) => risk(b) - risk(a)).slice(0, 3);
}
function pass(s: State): void {
  const shift = [1, 3, 2][s.round % 4];
  const given = s.hands.map((hand, i) => (i ? giveAway(hand) : s.picked));
  s.hands = s.hands.map((hand, i) => sorted([...hand.filter((c) => !given[i].includes(c)), ...given[(i - shift + 4) % 4]]));
  s.passing = false;
  s.picked = [];
  s.turn = s.hands.findIndex((x) => x.includes(TWO_OF_CLUBS));
}
function play(s: State, card: Card): void {
  s.hands[s.turn] = s.hands[s.turn].filter((c) => c !== card);
  s.trick.cards.push({ seat: s.turn, card });
  if (suit(card) === 1) s.broken = true;
  s.turn = (s.turn + 1) % 4;
}
/** Points of a deal. Whoever takes all 26 gives them to the others. */
export function count(won: Card[][]): number[] {
  const points = won.map((cards) => cards.reduce((n, c) => n + cost(c), 0));
  return points.includes(26) ? points.map((n) => (n === 26 ? 0 : 26)) : points;
}
export function choose(s: State, seat: number): Card {
  const can = [...legal(s, seat)].sort((a, b) => height(a) - height(b));
  const { cards } = s.trick;
  if (!cards.length) {
    // A low card of a short suit, away from the high spades.
    const queenOut = s.won.some((w) => w.includes(QUEEN)) || s.hands[seat].includes(QUEEN);
    const safe = can.filter((c) => suit(c) !== 0 || queenOut || height(c) < 10);
    return (safe.length ? safe : can)[0];
  }
  const lead = suit(cards[0].card);
  if (suit(can[0]) !== lead) return [...can].sort((a, b) => cost(b) * 20 + height(b) - cost(a) * 20 - height(a))[0];
  const top = Math.max(...cards.filter((x) => suit(x.card) === lead).map((x) => height(x.card)));
  const under = can.filter((c) => height(c) < top);
  if (under.length) return under.includes(QUEEN) ? QUEEN : under.at(-1)!;
  const free = can.filter((c) => c !== QUEEN);
  const list = free.length ? free : can;
  return cards.length === 3 && !cards.some((x) => cost(x.card)) ? list.at(-1)! : list[0];
}
export const game: HandGame<State, { pass: string; give: string; left: string; right: string; across: string; play: string; heart: string; taken: string; end: string }> = {
  seats: 4,
  words: {
    en: { pass: 'Pass 3 cards {d}', give: 'Pass these cards', left: 'to Mia', right: 'to Ana', across: 'to Leo', play: 'Play a card', heart: 'Hearts are open', taken: 'This deal', end: 'Points at the end' },
    zh: { pass: '选 3 张牌传给{d}', give: '传出这 3 张', left: '米娅', right: '安娜', across: '里奥', play: '请出牌', heart: '红桃已经可以领出', taken: '本局', end: '最后总分' },
    ja: { pass: '{d}に渡す3枚を選びましょう', give: 'この3枚を渡す', left: 'ミア', right: 'アナ', across: 'レオ', play: 'カードを出しましょう', heart: 'ハートから出せます', taken: '今回', end: '最終得点' },
    es: { pass: 'Pasa 3 cartas {d}', give: 'Pasar estas cartas', left: 'a Mía', right: 'a Ana', across: 'a Leo', play: 'Juega una carta', heart: 'Ya se puede salir con corazones', taken: 'Esta mano', end: 'Puntos finales' },
    pt: { pass: 'Passe 3 cartas {d}', give: 'Passar estas cartas', left: 'para Mia', right: 'para Ana', across: 'para Leo', play: 'Jogue uma carta', heart: 'Já se pode abrir com copas', taken: 'Esta mão', end: 'Pontos finais' },
  },
  deal(random) {
    const s = { points: [0, 0, 0, 0], round: 0 } as State;
    begin(s, random);
    return s;
  },
  mine: (s) => s.passing || (s.turn === 0 && s.trick.cards.length < 4 && s.hands[0].length > 0),
  pace: (s) => (s.trick.cards.length === 4 ? 1100 : 550),
  view(s, w) {
    const now = s.won.map((cards) => cards.reduce((n, c) => n + cost(c), 0));
    return {
      seats: s.points.map((n, i) => (i ? `· ${n}${now[i] ? ` +${now[i]}` : ''}` : `${n}${now[0] ? ` +${now[0]}` : ''}`)), turn: s.passing ? undefined : s.turn,
      middle: [0, 1, 2, 3].map((seat) => ({ card: s.trick.cards.find((x) => x.seat === seat)?.card, label: ['↓', '←', '↑', '→'][seat] })),
      playable: s.passing ? (s.picked.length === 3 ? s.picked : s.hands[0]) : legal(s, 0), picked: s.picked,
      say: s.passing ? w.pass.replace('{d}', [w.left, w.right, w.across][s.round % 4]) : s.turn === 0 && s.trick.cards.length < 4 ? w.play : s.broken ? w.heart : '',
      actions: s.passing ? [{ id: 'give', label: w.give, off: s.picked.length !== 3 }] : [],
    };
  },
  act(s, what) {
    if (s.passing) {
      if (what === 'give') {
        if (s.picked.length !== 3) return false;
        pass(s);
        return true;
      }
      if (typeof what !== 'number') return false;
      if (s.picked.includes(what)) s.picked = s.picked.filter((c) => c !== what);
      else if (s.picked.length < 3) s.picked.push(what);
      else return false;
      return true;
    }
    if (typeof what !== 'number' || !legal(s, 0).includes(what)) return false;
    play(s, what);
    return true;
  },
  think(s, random) {
    if (s.trick.cards.length === 4) {
      s.turn = taker(s.trick);
      s.won[s.turn].push(...s.trick.cards.map((x) => x.card));
      s.trick = { cards: [] };
      if (s.hands[0].length) return;
      const add = count(s.won);
      s.points = s.points.map((n, i) => n + add[i]);
      s.round++;
      if (Math.max(...s.points) < END) begin(s, random);
      else s.won = [[], [], [], []];
      return;
    }
    play(s, choose(s, s.turn));
  },
  result(s, w, names) {
    if (s.hands.some((x) => x.length) || s.trick.cards.length || Math.max(...s.points) < END) return null;
    return { won: s.points[0] === Math.min(...s.points), score: s.points[0], detail: `${w.end}: ${s.points.map((n, i) => `${names[i]} ${n}`).join(' · ')}` };
  },
};
