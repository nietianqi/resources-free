import type { HandGame } from '../cards/hands.ts';
import { sorted } from '../cards/hands.ts';
import { rank, RANKS, shuffled, type Card } from '../cards/deck.ts';

export interface State { hands: Card[][]; stock: Card[]; books: number[][]; turn: number; rank: number; told: { from: number; to: number; rank: number; got: number; luck: boolean } | null; known: number[][] }
const has = (s: State, seat: number, r: number) => s.hands[seat].filter((c) => rank(c) === r);
const low = (r: number) => r;
/** Four of a kind leave the hand, and an empty hand takes a new card. */
function tidy(s: State): void {
  s.hands.forEach((hand, seat) => {
    for (let r = 0; r < 13; r++) if (has(s, seat, r).length === 4) {
      s.hands[seat] = s.hands[seat].filter((c) => rank(c) !== r);
      s.books[seat].push(r);
      s.known.forEach((k, i) => (s.known[i] = k.filter((x) => x !== r)));
    }
    if (!s.hands[seat].length && s.stock.length) s.hands[seat].push(...s.stock.splice(-Math.min(5, s.stock.length)));
    void hand;
  });
  s.hands[0] = sorted(s.hands[0], true, low);
}
export function ask(s: State, from: number, r: number): void {
  const seat = s.turn;
  const got = has(s, from, r);
  s.hands[from] = s.hands[from].filter((c) => rank(c) !== r);
  s.hands[seat].push(...got);
  let luck = got.length > 0;
  if (!luck) {
    const card = s.stock.pop();
    if (card !== undefined) {
      s.hands[seat].push(card);
      luck = rank(card) === r;
    }
  }
  s.told = { from, to: seat, rank: r, got: got.length, luck };
  // Everybody heard who looks for which rank.
  s.known[from] = s.known[from].filter((x) => x !== r);
  s.known[seat] = [...s.known[seat].filter((x) => x !== r), r];
  s.rank = -1;
  tidy(s);
  if (!luck) s.turn = (s.turn + 1) % 4;
  for (let i = 0; i < 4 && !s.hands[s.turn].length; i++) s.turn = (s.turn + 1) % 4;
}
const done = (s: State) => s.books.reduce((n, b) => n + b.length, 0) === 13;

export const game: HandGame<State, { rank: string; who: string; got: string; fish: string; luck: string; books: string }> = {
  seats: 4,
  words: {
    en: { rank: 'Tap a rank in your hand', who: 'Who do you ask for {r}?', got: '{a} asked {b} for {r} and got {k}', fish: '{a} asked {b} for {r}: go fish!', luck: '{a} asked {b} for {r}, went fishing and drew one!', books: 'Sets' },
    zh: { rank: '先点一张手牌选点数', who: '向谁要 {r}？', got: '{a}向{b}要 {r}，拿到 {k} 张', fish: '{a}向{b}要 {r}：没有，去钓鱼！', luck: '{a}向{b}要 {r} 没要到，却从牌堆里钓到了一张！', books: '四张' },
    ja: { rank: '手札から数字を選びましょう', who: '{r}をだれに聞きますか？', got: '{a}が{b}に{r}を聞いて{k}枚もらいました', fish: '{a}が{b}に{r}を聞きました。ありません、山から1枚！', luck: '{a}が{b}に{r}を聞いて外れましたが、山から{r}を引きました！', books: 'セット' },
    es: { rank: 'Toca un número de tu mano', who: '¿A quién le pides {r}?', got: '{a} pidió {r} a {b} y recibió {k}', fish: '{a} pidió {r} a {b}: ¡a pescar!', luck: '{a} pidió {r} a {b}, fue a pescar y sacó una.', books: 'Grupos' },
    pt: { rank: 'Toque em um número da sua mão', who: 'A quem você pede {r}?', got: '{a} pediu {r} a {b} e recebeu {k}', fish: '{a} pediu {r} a {b}: vá pescar!', luck: '{a} pediu {r} a {b}, foi pescar e tirou uma!', books: 'Grupos' },
  },
  deal(random) {
    const deck = shuffled(random);
    const s: State = { hands: Array.from({ length: 4 }, () => deck.splice(0, 5)), stock: deck, books: [[], [], [], []], turn: 0, rank: -1, told: null, known: [[], [], [], []] };
    tidy(s);
    return s;
  },
  mine: (s) => s.turn === 0,
  pace: () => 1700,
  view(s, w, names) {
    const x = s.told;
    const told = x ? (x.got ? w.got : x.luck ? w.luck : w.fish).replace('{a}', names[x.to]).replace('{b}', names[x.from]).replaceAll('{r}', RANKS[x.rank]).replace('{k}', String(x.got)) : '';
    return {
      seats: s.books.map((b, i) => (i ? `· ${b.map((r) => RANKS[r]).join(' ') || '–'}` : `${b.length}/13`)), turn: s.turn, ask: s.turn === 0 && s.rank >= 0,
      middle: [{ down: s.stock.length > 0, count: s.stock.length }, ...s.books[0].map((r) => ({ card: r, label: '×4' }))],
      playable: s.hands[0], picked: s.hands[0].filter((c) => rank(c) === s.rank),
      say: s.turn === 0 && s.rank >= 0 ? w.who.replace('{r}', RANKS[s.rank]) : told ? told : w.rank,
    };
  },
  act(s, what) {
    if (typeof what === 'number') {
      s.rank = rank(what);
      return true;
    }
    const seat = Number(what[4]);
    if (!what.startsWith('seat') || s.rank < 0 || !s.hands[seat].length) return false;
    ask(s, seat, s.rank);
    return true;
  },
  think(s, random) {
    const seat = s.turn;
    const mine = [...new Set(s.hands[seat].map(rank))];
    const others = [0, 1, 2, 3].filter((i) => i !== seat && s.hands[i].length);
    if (!others.length) return ask(s, (seat + 1) % 4, mine[0]);
    // The computer sometimes forgets what it has heard.
    const sure = random() < 0.6 ? mine.flatMap((r) => others.filter((i) => s.known[i].includes(r)).map((i) => [i, r])) : [];
    const [from, r] = sure[0] ?? [others[Math.floor(random() * others.length)], mine[Math.floor(random() * mine.length)]];
    ask(s, from, r);
  },
  result(s, w, names) {
    if (!done(s)) return null;
    const counts = s.books.map((b) => b.length);
    return { won: counts[0] === Math.max(...counts), score: counts[0], detail: `${w.books}: ${counts.map((n, i) => `${names[i]} ${n}`).join(' · ')}` };
  },
};
