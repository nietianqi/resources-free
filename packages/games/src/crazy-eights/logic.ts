import type { HandGame } from '../cards/hands.ts';
import { sorted } from '../cards/hands.ts';
import { rank, shuffled, suit, SUITS, type Card } from '../cards/deck.ts';

export interface State { hands: Card[][]; stock: Card[]; pile: Card[]; suit: number; turn: number; drawn: boolean; asking: boolean; passes: number; last: string }
export const worth = (card: Card): number => (rank(card) === 7 ? 50 : Math.min(rank(card) + 1, 10));
export const fits = (s: State, card: Card): boolean => rank(card) === 7 || suit(card) === s.suit || rank(card) === rank(s.pile.at(-1)!);
export const open = (s: State, seat: number): Card[] => s.hands[seat].filter((card) => fits(s, card));
/** The stock is made again from the played cards. */
function refill(s: State): void {
  if (s.stock.length || s.pile.length < 2) return;
  s.stock = s.pile.splice(0, s.pile.length - 1).reverse();
}
const pass = (s: State) => {
  s.turn = (s.turn + 1) % 4;
  s.drawn = false;
};
function play(s: State, card: Card, color?: number): void {
  s.hands[s.turn] = s.hands[s.turn].filter((c) => c !== card);
  s.pile.push(card);
  s.suit = color ?? suit(card);
  s.passes = 0;
  pass(s);
}
function draw(s: State): boolean {
  refill(s);
  const card = s.stock.pop();
  if (card === undefined) return false;
  s.hands[s.turn].push(card);
  if (!s.turn) s.hands[0] = sorted(s.hands[0]);
  s.drawn = true;
  return true;
}
/** The suit the player holds most cards of, without the eights. */
const favorite = (hand: Card[]) => [0, 1, 2, 3].map((x) => ({ x, n: hand.filter((c) => suit(c) === x && rank(c) !== 7).length })).sort((a, b) => b.n - a.n)[0].x;
const left = (s: State, seat: number) => s.hands[seat].reduce((n, c) => n + worth(c), 0);

export const game: HandGame<State, { pick: string; draw: string; pass: string; suit: string; play: string; points: string; winner: string }> = {
  seats: 4,
  words: {
    en: { pick: 'Choose the suit that comes next', draw: 'Draw a card', pass: 'Pass', suit: 'Suit to follow', play: 'Play a matching card or an 8', points: 'Points', winner: '{n} is out of cards' },
    zh: { pick: '选择接下来要跟的花色', draw: '摸一张', pass: '跳过', suit: '要跟的花色', play: '出一张相同花色、相同点数的牌，或者出 8', points: '得分', winner: '{n}先出完了牌' },
    ja: { pick: '次のマークを選びましょう', draw: '1枚引く', pass: 'パス', suit: '今のマーク', play: '同じマークか数字、または8を出せます', points: '得点', winner: '{n}がカードを出し切りました' },
    es: { pick: 'Elige el palo que sigue', draw: 'Robar una carta', pass: 'Pasar', suit: 'Palo que sigue', play: 'Juega una carta que coincida o un 8', points: 'Puntos', winner: '{n} se quedó sin cartas' },
    pt: { pick: 'Escolha o próximo naipe', draw: 'Comprar uma carta', pass: 'Passar', suit: 'Naipe da vez', play: 'Jogue uma carta que combine ou um 8', points: 'Pontos', winner: '{n} ficou sem cartas' },
  },
  deal(random) {
    const deck = shuffled(random);
    const hands = Array.from({ length: 4 }, () => deck.splice(0, 5));
    hands[0] = sorted(hands[0]);
    const at = deck.findIndex((c) => rank(c) !== 7);
    const [first] = deck.splice(at, 1);
    return { hands, stock: deck, pile: [first], suit: suit(first), turn: 0, drawn: false, asking: false, passes: 0, last: '' };
  },
  mine: (s) => s.turn === 0,
  view(s, w) {
    const can = open(s, 0);
    return {
      seats: s.hands.map((_, i) => (i ? '' : `${s.hands[0].length}`)), turn: s.turn,
      middle: [{ down: s.stock.length > 0, id: 'draw', label: w.draw, count: s.stock.length }, { card: s.pile.at(-1), label: `${w.suit}: ${SUITS[s.suit]}` }],
      playable: can,
      say: s.turn ? '' : s.asking ? w.pick : can.length ? w.play : '',
      actions: s.asking ? SUITS.map((x, i) => ({ id: `suit${i}`, label: x })) : s.turn === 0 && (s.drawn || (!s.stock.length && s.pile.length < 2)) ? [{ id: 'pass', label: w.pass }] : [],
      picked: s.asking ? s.hands[0].filter((c) => String(c) === s.last) : [],
    };
  },
  act(s, what) {
    if (typeof what === 'number') {
      if (!fits(s, what)) return false;
      s.asking = rank(what) === 7 && s.hands[0].length > 1;
      if (s.asking) s.last = String(what);
      else play(s, what);
      return true;
    }
    if (what.startsWith('suit') && s.asking) {
      s.asking = false;
      play(s, Number(s.last), Number(what[4]));
      return true;
    }
    if (what === 'draw') return !s.drawn && !s.asking && draw(s);
    if (what !== 'pass') return false;
    s.passes++;
    pass(s);
    return true;
  },
  think(s) {
    const can = open(s, s.turn);
    if (!can.length) {
      if (!s.drawn && draw(s)) return;
      s.passes++;
      return pass(s);
    }
    // Eights are kept as long as something else fits. High cards go first.
    const hand = s.hands[s.turn];
    const card = [...can].sort((a, b) => Number(rank(a) === 7) - Number(rank(b) === 7) || hand.filter((c) => suit(c) === suit(b)).length - hand.filter((c) => suit(c) === suit(a)).length || worth(b) - worth(a))[0];
    play(s, card, rank(card) === 7 ? favorite(hand) : undefined);
  },
  result(s, w, names) {
    let out = s.hands.findIndex((hand) => !hand.length);
    // Nobody can go on: the lightest hand wins.
    if (out < 0 && s.passes >= 8) out = [0, 1, 2, 3].sort((a, b) => left(s, a) - left(s, b))[0];
    if (out < 0) return null;
    const score = [0, 1, 2, 3].reduce((n, i) => n + (i === out ? 0 : left(s, i)), 0);
    return { won: out === 0, score, noBest: out !== 0, detail: out ? w.winner.replace('{n}', names[out]) : `${w.points}: ${score}` };
  },
};
