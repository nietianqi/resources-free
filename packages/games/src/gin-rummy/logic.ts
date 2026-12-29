import type { HandGame } from '../cards/hands.ts';
import { rank, shuffled, suit, type Card } from '../cards/deck.ts';

export const END = 100;
export const worth = (card: Card): number => Math.min(rank(card) + 1, 10);
const sum = (cards: Card[]) => cards.reduce((n, c) => n + worth(c), 0);
export interface State { hands: Card[][]; stock: Card[]; pile: Card[]; turn: number; drawn: boolean; taken: number; points: [number, number]; note: string; ended: { hands: Card[][]; win: number; got: number; gin: boolean } | null; first: number }
/** All groups of one rank and runs of one suit in a hand. */
export function melds(cards: Card[]): Card[][] {
  const out: Card[][] = [];
  for (let r = 0; r < 13; r++) {
    const same = cards.filter((c) => rank(c) === r);
    if (same.length >= 3) out.push(same);
    if (same.length === 4) for (const c of same) out.push(same.filter((x) => x !== c));
  }
  for (let s = 0; s < 4; s++) for (let from = 0; from < 11; from++) for (let n = 3; from + n <= 13; n++) {
    const run = Array.from({ length: n }, (_, i) => s * 13 + from + i);
    if (!run.every((c) => cards.includes(c))) break;
    out.push(run);
  }
  return out;
}
/** The split of a hand that leaves the fewest points outside of melds. */
export function best(cards: Card[]): { melds: Card[][]; rest: Card[]; points: number } {
  let top = { melds: [] as Card[][], rest: cards, points: sum(cards) };
  const all = melds(cards);
  const walk = (at: number, chosen: Card[][], rest: Card[]) => {
    const points = sum(rest);
    if (points < top.points) top = { melds: chosen, rest, points };
    for (let i = at; i < all.length; i++) if (all[i].every((c) => rest.includes(c))) walk(i + 1, [...chosen, all[i]], rest.filter((c) => !all[i].includes(c)));
  };
  walk(0, [], cards);
  return top;
}
/** What the other side has left after adding cards to the melds of the one who knocked. */
export function layOff(cards: Card[], onto: Card[][]): number {
  const split = best(cards);
  const groups = onto.map((m) => [...m]);
  let rest = split.rest;
  for (let again = true; again;) {
    again = false;
    for (const c of rest) {
      const m = groups.find((g) => (rank(g[0]) === rank(g[1]) ? rank(c) === rank(g[0]) : suit(c) === suit(g[0]) && (c === Math.min(...g) - 1 || c === Math.max(...g) + 1)));
      if (!m) continue;
      m.push(c);
      rest = rest.filter((x) => x !== c);
      again = true;
      break;
    }
  }
  return sum(rest);
}
/** Melds first, then the loose cards from low to high. */
const order = (cards: Card[]) => {
  const split = best(cards);
  return [...split.melds.flat(), ...split.rest.sort((a, b) => rank(a) - rank(b) || a - b)];
};
function begin(s: State, random: () => number): void {
  const deck = shuffled(random);
  s.hands = [order(deck.splice(0, 10)), deck.splice(0, 10)];
  s.pile = [deck.pop()!];
  s.stock = deck;
  s.turn = s.first;
  s.drawn = false;
  s.taken = -1;
  s.ended = null;
}
export function knock(s: State, seat: number, card: Card): void {
  s.hands[seat] = s.hands[seat].filter((c) => c !== card);
  s.pile.push(card);
  const mine = best(s.hands[seat]);
  const other = mine.points ? layOff(s.hands[1 - seat], mine.melds) : best(s.hands[1 - seat]).points;
  const gin = mine.points === 0;
  const win = gin || other > mine.points ? seat : 1 - seat;
  const got = gin ? 25 + other : win === seat ? other - mine.points : 25 + mine.points - other;
  s.points[win] += got;
  s.ended = { hands: s.hands.map(order), win, got, gin };
}
/** The card whose loss hurts least. */
export function throwAway(hand: Card[], keep = -1): Card {
  const near = (c: Card) => hand.filter((x) => x !== c && (rank(x) === rank(c) || (suit(x) === suit(c) && Math.abs(x - c) < 3))).length;
  return hand.filter((c) => c !== keep).map((c) => ({ c, v: best(hand.filter((x) => x !== c)).points * 10 + near(c) * 14 - worth(c) })).sort((a, b) => a.v - b.v)[0].c;
}
function finish(s: State, card: Card): void {
  s.hands[s.turn] = s.hands[s.turn].filter((c) => c !== card);
  if (!s.turn) s.hands[0] = order(s.hands[0]);
  s.pile.push(card);
  s.turn = 1 - s.turn;
  s.drawn = false;
  s.taken = -1;
}
/** Two cards left in the stock: nobody wins the deal. */
const isDead = (s: State) => !s.ended && !s.drawn && s.stock.length <= 2;

export const game: HandGame<State, { draw: string; drop: string; knock: string; loose: string; stock: string; pile: string; next: string; gin: string; won: string; dead: string }> = {
  seats: 2,
  words: {
    en: { draw: 'Draw from the stock or take the open card', drop: 'Tap the card you throw away', knock: 'Knock', loose: 'Loose points', stock: 'Stock', pile: 'Open card', next: 'Next deal', gin: 'Gin!', won: '{n} gets {k} points', dead: 'The stock is used up. Nobody scores.' },
    zh: { draw: '从牌堆摸一张，或拿走明牌', drop: '点一张牌打出去', knock: '敲牌', loose: '散牌点数', stock: '牌堆', pile: '明牌', next: '下一局', gin: '全部成组！', won: '{n}得 {k} 分', dead: '牌堆用完了，本局无人得分。' },
    ja: { draw: '山札から引くか、表のカードを取りましょう', drop: '捨てるカードをタップ', knock: 'ノック', loose: '残り点', stock: '山札', pile: '捨て札', next: '次の回', gin: 'ジン！', won: '{n}に{k}点', dead: '山札がなくなりました。得点はありません。' },
    es: { draw: 'Roba del mazo o toma la carta abierta', drop: 'Toca la carta que descartas', knock: 'Cerrar', loose: 'Puntos sueltos', stock: 'Mazo', pile: 'Descarte', next: 'Siguiente mano', gin: '¡Gin!', won: '{n}: {k} puntos', dead: 'El mazo se acabó. Nadie suma puntos.' },
    pt: { draw: 'Compre do monte ou pegue a carta aberta', drop: 'Toque na carta que vai descartar', knock: 'Bater', loose: 'Pontos soltos', stock: 'Monte', pile: 'Descarte', next: 'Próxima mão', gin: 'Gin!', won: '{n}: {k} pontos', dead: 'O monte acabou. Ninguém pontua.' },
  },
  deal(random) {
    const s = { points: [0, 0], first: 0 } as unknown as State;
    begin(s, random);
    return s;
  },
  mine: (s) => s.turn === 0 || !!s.ended || isDead(s),
  pace: () => 800,
  view(s, w, names) {
    const loose = best(s.hands[0]).points;
    const score = (i: 0 | 1) => String(s.points[i]);
    if (s.ended || isDead(s)) {
      const theirs = (s.ended?.hands ?? s.hands)[1];
      return {
        seats: [score(0), `· ${score(1)}`], middle: theirs.map((card) => ({ card })), playable: [],
        say: s.ended ? `${s.ended.gin ? `${w.gin} ` : ''}${w.won.replace('{n}', names[s.ended.win]).replace('{k}', String(s.ended.got))}` : w.dead,
        actions: [{ id: 'next', label: w.next }],
      };
    }
    const drop = s.drawn ? throwAway(s.hands[0], s.taken) : -1;
    const after = s.drawn ? best(s.hands[0].filter((c) => c !== drop)).points : 99;
    return {
      seats: [score(0), `· ${score(1)}`], turn: s.turn,
      middle: [{ down: true, id: 'stock', count: s.stock.length, label: w.stock }, { card: s.pile.at(-1), id: 'pile', label: w.pile }],
      playable: s.drawn ? s.hands[0].filter((c) => c !== s.taken) : [],
      say: s.turn ? '' : `${s.drawn ? w.drop : w.draw} · ${w.loose}: ${s.drawn ? after : loose}`,
      actions: s.drawn && s.turn === 0 && after <= 10 ? [{ id: 'knock', label: after ? w.knock : w.gin }] : [],
    };
  },
  act(s, what) {
    if (what === 'next') {
      if (!s.ended && !isDead(s)) return false;
      if (Math.max(...s.points) >= END) return false;
      s.first = 1 - s.first;
      begin(s, Math.random);
      return true;
    }
    if (s.ended || isDead(s)) return false;
    if (what === 'stock' || what === 'pile') {
      if (s.drawn) return false;
      const card = (what === 'stock' ? s.stock : s.pile).pop();
      if (card === undefined) return false;
      s.hands[0] = order([...s.hands[0], card]);
      s.drawn = true;
      s.taken = what === 'pile' ? card : -1;
      return true;
    }
    if (!s.drawn) return false;
    if (what === 'knock') {
      const card = throwAway(s.hands[0], s.taken);
      if (best(s.hands[0].filter((c) => c !== card)).points > 10) return false;
      knock(s, 0, card);
      return true;
    }
    if (typeof what !== 'number' || what === s.taken) return false;
    finish(s, what);
    return true;
  },
  think(s) {
    const hand = s.hands[1];
    if (!s.drawn) {
      const top = s.pile.at(-1)!;
      const now = best(hand).points;
      const with_ = [...hand, top];
      const better = best(with_.filter((c) => c !== throwAway(with_, top))).points < now - 3 && best(with_).melds.flat().includes(top);
      const card = (better ? s.pile : s.stock).pop()!;
      hand.push(card);
      s.drawn = true;
      s.taken = better ? card : -1;
      return;
    }
    const card = throwAway(hand, s.taken);
    const points = best(hand.filter((c) => c !== card)).points;
    // Early on it knocks with ten, later it waits for a better hand.
    if (points === 0 || (points <= 10 && (s.stock.length > 18 || points <= 5))) knock(s, 1, card);
    else finish(s, card);
  },
  result(s, _, names) {
    if (!s.ended || Math.max(...s.points) < END) return null;
    return { won: s.points[0] > s.points[1], score: s.points[0] - s.points[1], detail: `${names[0]} ${s.points[0]} · ${names[1]} ${s.points[1]}` };
  },
};
