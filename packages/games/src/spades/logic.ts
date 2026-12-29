import type { HandGame } from '../cards/hands.ts';
import { sorted } from '../cards/hands.ts';
import { shuffled, suit, type Card } from '../cards/deck.ts';
import { follow, height, taker, type Trick } from '../cards/tricks.ts';

export const END = 200;
export interface State { hands: Card[][]; trick: Trick; bids: number[]; taken: number[]; points: [number, number]; bags: [number, number]; turn: number; round: number; broken: boolean }
/** A guess at how many tricks a hand is good for. */
export function guess(hand: Card[]): number {
  let n = 0;
  for (let x = 0; x < 4; x++) {
    const list = hand.filter((c) => suit(c) === x).map(height).sort((a, b) => b - a);
    if (!x) n += list.filter((v, i) => v >= 10 - i || i > 2).length * 0.9;
    else {
      if (list[0] === 12) n += 0.95;
      if (list.includes(11) && list.length > 1) n += 0.65;
      if (list.length < 2 && hand.filter((c) => !suit(c)).length > 2) n += 0.6;
    }
  }
  return Math.max(1, Math.round(n));
}
export function legal(s: State, seat: number): Card[] {
  const hand = s.hands[seat];
  if (s.trick.cards.length) return follow(hand, s.trick);
  const plain = hand.filter((c) => suit(c));
  return s.broken || !plain.length ? hand : plain;
}
function begin(s: State, random: () => number): void {
  const deck = shuffled(random);
  s.hands = Array.from({ length: 4 }, () => sorted(deck.splice(0, 13)));
  s.trick = { cards: [] };
  s.bids = [-1, -1, -1, -1];
  s.taken = [0, 0, 0, 0];
  s.broken = false;
  s.turn = s.round % 4;
}
/** 10 points for every trick bid, one for each more, and minus 100 for every tenth of those. */
export function settle(bid: number, taken: number, bags: number): { points: number; bags: number } {
  if (taken < bid) return { points: -10 * bid, bags };
  const all = bags + taken - bid;
  return { points: bid * 10 + (taken - bid) - (all >= 10 ? 100 : 0), bags: all % 10 };
}
function play(s: State, card: Card): void {
  s.hands[s.turn] = s.hands[s.turn].filter((c) => c !== card);
  s.trick.cards.push({ seat: s.turn, card });
  if (!suit(card)) s.broken = true;
  s.turn = (s.turn + 1) % 4;
}
export function choose(s: State, seat: number): Card {
  const can = [...legal(s, seat)].sort((a, b) => Number(!suit(a)) - Number(!suit(b)) || height(a) - height(b));
  const mate = (seat + 2) % 4;
  const enough = s.taken[seat] + s.taken[mate] >= s.bids[seat] + s.bids[mate];
  const { cards } = s.trick;
  if (!cards.length) {
    const plain = can.filter((c) => suit(c));
    const list = plain.length ? plain : can;
    return !enough && height(list.at(-1)!) >= 11 ? [...list].sort((a, b) => height(b) - height(a))[0] : [...list].sort((a, b) => height(a) - height(b))[0];
  }
  const best = taker(s.trick, 0);
  const wins = can.filter((c) => taker({ cards: [...cards, { seat, card: c }] }, 0) === seat);
  const mateHas = best === mate && (cards.length === 3 || height(cards.find((x) => x.seat === mate)!.card) >= 11);
  if (!wins.length || mateHas || (enough && cards.length === 3)) {
    const loses = can.filter((c) => !wins.includes(c));
    return (loses.length ? loses : can)[0];
  }
  // The last seat takes the trick as cheaply as it can.
  return cards.length === 3 || !suit(wins[0]) ? wins[0] : wins.at(-1)!;
}
export const game: HandGame<State, { bid: string; play: string; us: string; them: string; tricks: string }> = {
  seats: 4,
  words: {
    en: { bid: 'How many tricks will you take?', play: 'Play a card. Leo is your partner.', us: 'You and Leo', them: 'Mia and Ana', tricks: 'Tricks' },
    zh: { bid: '你打算拿几墩？', play: '请出牌，里奥是你的搭档。', us: '你和里奥', them: '米娅和安娜', tricks: '墩数' },
    ja: { bid: '何トリック取りますか？', play: 'カードを出しましょう。レオが味方です。', us: 'あなたとレオ', them: 'ミアとアナ', tricks: 'トリック' },
    es: { bid: '¿Cuántas bazas harás?', play: 'Juega una carta. Leo es tu compañero.', us: 'Tú y Leo', them: 'Mía y Ana', tricks: 'Bazas' },
    pt: { bid: 'Quantas vazas você vai fazer?', play: 'Jogue uma carta. Leo é seu parceiro.', us: 'Você e Leo', them: 'Mia e Ana', tricks: 'Vazas' },
  },
  deal(random) {
    const s = { points: [0, 0], bags: [0, 0], round: 0 } as unknown as State;
    begin(s, random);
    return s;
  },
  mine: (s) => s.turn === 0 && s.trick.cards.length < 4 && s.hands[0].length > 0,
  pace: (s) => (s.trick.cards.length === 4 ? 1100 : 550),
  view(s, w) {
    const note = (i: number) => (s.bids[i] < 0 ? '' : `${s.taken[i]}/${s.bids[i]}`);
    const bidding = s.bids.includes(-1);
    return {
      seats: s.hands.map((_, i) => (i ? `· ${note(i)}` : note(0) || '–')), turn: s.turn,
      middle: [0, 1, 2, 3].map((seat) => ({ card: s.trick.cards.find((x) => x.seat === seat)?.card, label: ['↓', '←', '↑', '→'][seat] })),
      playable: bidding ? [] : legal(s, 0),
      say: s.turn === 0 && bidding ? w.bid : `${w.us} ${s.points[0]} · ${w.them} ${s.points[1]}`,
      actions: s.turn === 0 && bidding ? Array.from({ length: 9 }, (_, i) => ({ id: `bid${i + 1}`, label: String(i + 1) })) : [],
    };
  },
  act(s, what) {
    if (s.bids[0] < 0) {
      if (typeof what === 'number' || !what.startsWith('bid')) return false;
      s.bids[0] = Number(what.slice(3));
      s.turn = 1;
      return true;
    }
    if (typeof what !== 'number' || s.bids.includes(-1) || !legal(s, 0).includes(what)) return false;
    play(s, what);
    return true;
  },
  think(s, random) {
    if (s.bids.includes(-1)) {
      s.bids[s.turn] = guess(s.hands[s.turn]);
      s.turn = (s.turn + 1) % 4;
      return;
    }
    if (s.trick.cards.length < 4) return play(s, choose(s, s.turn));
    s.turn = taker(s.trick, 0);
    s.taken[s.turn]++;
    s.trick = { cards: [] };
    if (s.hands[0].length) return;
    for (const side of [0, 1] as const) {
      const done = settle(s.bids[side] + s.bids[side + 2], s.taken[side] + s.taken[side + 2], s.bags[side]);
      s.points[side] += done.points;
      s.bags[side] = done.bags;
    }
    s.round++;
    if (!isOver(s)) begin(s, random);
  },
  result(s, w) {
    if (s.hands.some((x) => x.length) || s.trick.cards.length || !isOver(s)) return null;
    return { won: s.points[0] > s.points[1], score: s.points[0], detail: `${w.us} ${s.points[0]} · ${w.them} ${s.points[1]}` };
  },
};
export const isOver = (s: State): boolean => s.points[0] !== s.points[1] && (Math.max(...s.points) >= END || Math.min(...s.points) <= -END);
