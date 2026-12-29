import { near, next, other, range, STRAIGHT, type Duel, type Move, type Side } from '../boards/duel.ts';

const S = 9;
const N = 81;
export const LIMIT = 400;
/** 1 pawn, 2 lance, 3 knight, 4 silver, 5 gold, 6 bishop, 7 rook, 8 king. Promoted pieces add 8, side 2 adds 20. */
const NAMES = ' 歩香桂銀金角飛玉と杏圭全?馬龍';
const WORTH = [0, 90, 230, 250, 370, 440, 570, 640, 10000, 420, 420, 420, 430, 0, 800, 900];
const HAND = [0, 105, 260, 280, 400, 470, 620, 700];
const kind = (v: number) => v % 20;
const side = (v: number): Side | 0 => (v ? (v > 20 ? 2 : 1) : 0);
const GOLD = [[0, -1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1]];
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const STEPS: number[][][] = [[], [[0, -1]], [], [[1, -2], [-1, -2]], [[0, -1], ...DIAGONAL], GOLD, [], [], [...STRAIGHT, ...DIAGONAL], GOLD, GOLD, GOLD, GOLD, [], STRAIGHT, DIAGONAL];
const SLIDES: number[][][] = [[], [], [[0, -1]], [], [], [], DIAGONAL, STRAIGHT, [], [], [], [], [], [], DIAGONAL, STRAIGHT];
/** Places in hand follow the board: 81 to 87 for side 1, 88 to 94 for side 2. */
const hand = (s: Side, k: number) => N + (s === 1 ? 0 : 7) + k - 1;
const row = (i: number, s: Side) => (s === 1 ? Math.floor(i / S) : 8 - Math.floor(i / S));
/** Pieces that could never move again from there. */
const stuck = (k: number, i: number, s: Side) => (k === 1 || k === 2 ? row(i, s) < 1 : k === 3 && row(i, s) < 2);

function raw(b: number[], turn: Side, drops = true): Move[] {
  const out: Move[] = [];
  const flip = turn === 1 ? 1 : -1;
  const add = (from: number, to: number, k: number) => {
    if (to < 0 || side(b[to]) === turn) return;
    const take = b[to] ? [to] : undefined;
    const v = take ? WORTH[kind(b[to])] * 10 - WORTH[k] + 9000 : 0;
    const up = k < 8 && k !== 5 && (row(from, turn) < 3 || row(to, turn) < 3);
    if (up) out.push({ path: [from, to], take, v: v + 600, name: 'up' });
    if (!stuck(k, to, turn)) out.push(up ? { path: [from, to], take, v, name: 'stay' } : { path: [from, to], take, v });
  };
  for (let i = 0; i < N; i++) {
    if (side(b[i]) !== turn) continue;
    const k = kind(b[i]);
    for (const [dx, dy] of STEPS[k]) add(i, near(i, dx, dy * flip, S, S), k);
    for (const [dx, dy] of SLIDES[k]) for (let to = near(i, dx, dy * flip, S, S); to >= 0; to = near(to, dx, dy * flip, S, S)) {
      add(i, to, k);
      if (b[to]) break;
    }
  }
  if (!drops) return out;
  const files = range(S, (x) => range(S, (y) => b[y * S + x]).includes(turn === 1 ? 1 : 21));
  for (let k = 1; k < 8; k++) {
    if (!b[hand(turn, k)]) continue;
    for (let i = 0; i < N; i++) if (!b[i] && !stuck(k, i, turn) && !(k === 1 && files[i % S])) out.push({ path: [hand(turn, k), i] });
  }
  return out;
}
function move(b: number[], m: Move, turn: Side): number[] {
  const n = [...b];
  const [from, to] = m.path;
  if (from >= N) {
    n[from]--;
    n[to] = from - hand(turn, 1) + 1 + (turn === 2 ? 20 : 0);
    return n;
  }
  if (n[to] && kind(n[to]) !== 8) {
    const k = kind(n[to]);
    n[hand(turn, k > 8 ? k - 8 : k)]++;
  }
  n[to] = n[from] + (m.name === 'up' ? 8 : 0);
  n[from] = 0;
  return n;
}
export const check = (b: number[], s: Side) => {
  const king = b.indexOf(s === 1 ? 8 : 28);
  return raw(b, other(s), false).some((m) => m.path[1] === king);
};
const legal = (b: number[], turn: Side) => raw(b, turn).filter((m) => !check(move(b, m, turn), turn));

export const game: Duel = {
  width: 9,
  height: 11.4,
  cells: [
    ...range(N, (i) => ({ x: i % S, y: Math.floor(i / S) + 1.2, kind: 'sq' })),
    ...range(7, (k) => ({ x: 1 + k, y: 10.4, kind: 'hand' })),
    ...range(7, (k) => ({ x: 7 - k, y: 0, kind: 'hand' })),
  ],
  open: () => {
    const b = Array<number>(N + 14).fill(0);
    [2, 3, 4, 5, 8, 5, 4, 3, 2].forEach((k, x) => {
      b[72 + x] = k;
      b[x] = k + 20;
      b[54 + x] = 1;
      b[18 + x] = 21;
    });
    [b[64], b[70], b[16], b[10]] = [6, 7, 26, 27];
    return { b, turn: 1, n: { t: 0 } };
  },
  // A pawn may not be dropped to give checkmate.
  moves: (p) => legal(p.b, p.turn).filter((m) => {
    if (m.path[0] !== hand(p.turn, 1)) return true;
    const after = move(p.b, m, p.turn);
    return !check(after, other(p.turn)) || legal(after, other(p.turn)).length > 0;
  }),
  fast: (p) => raw(p.b, p.turn),
  play: (p, m) => next(p, move(p.b, m, p.turn), { t: p.n.t + 1 }),
  result: (p) => (!p.b.includes(p.turn === 1 ? 8 : 28) ? other(p.turn) : p.n.t >= LIMIT ? 0 : null),
  worth(p) {
    const { b } = p;
    const kings = [b.indexOf(8), b.indexOf(28)];
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const v = b[i];
      if (!v) continue;
      const s = side(v) as Side;
      const k = kind(v);
      let value = WORTH[k];
      const near2 = (king: number) => Math.max(Math.abs((king % S) - (i % S)), Math.abs(Math.floor(king / S) - Math.floor(i / S)));
      if (k === 4 || k === 5) value += Math.max(0, 4 - near2(kings[s - 1])) * 7;
      if (k !== 8 && k !== 1) value += Math.max(0, 4 - near2(kings[2 - s])) * 8;
      if (k === 1) value += (6 - row(i, s)) * 4;
      if (k === 8) value += row(i, s) * 10 + Math.abs((i % S) - 4) * 9;
      sum += s === 2 ? value : -value;
    }
    for (let k = 1; k < 8; k++) sum += (b[hand(2, k)] - b[hand(1, k)]) * HAND[k];
    return sum;
  },
  depth: { easy: 1, medium: 2, hard: 5 },
  quiet: () => false,
  look(p, i) {
    const v = p.b[i];
    if (i >= N) {
      const s = i < N + 7 ? 1 : 2;
      return v ? { c: `s${s}`, t: NAMES[((i - N) % 7) + 1] + (v > 1 ? v : '') } : { c: 'none', off: true };
    }
    return v ? { c: `s${side(v)} ${kind(v) > 8 ? 'up' : ''} ${kind(v) === 8 && check(p.b, side(v) as Side) ? 'check' : ''}`, t: NAMES[kind(v)] } : { c: '' };
  },
};
