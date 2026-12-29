import { other, range, type Duel, type Move, type Position, type Side } from '../boards/duel.ts';

export const MEN = 7;
export const END = 15;
/** Steps on a flower give another throw. The flower in the middle is also safe. */
export const FLOWERS = [4, 8, 14];
/** b[(side - 1) * 16 + step] counts pieces: step 0 is the start, 15 the end. Steps 5 to 12 are shared. */
const at = (s: Side, k: number) => (s - 1) * 16 + k;
const shared = (k: number) => k > 4 && k < 13;
/** Row and column of each step. */
const spot = (s: Side, k: number): [number, number] => {
  const row = s === 1 ? 2 : 0;
  if (k < 5) return [4 - k, row];
  if (k < 13) return [k - 5, 1];
  return [20 - k, row];
};
const CELLS = [
  ...([1, 2] as Side[]).flatMap((s) => range(16, (k) => k).filter((k) => k < 5 || k > 12).map((k) => ({ s, k }))),
  ...range(8, (k) => ({ s: 0 as Side | 0, k: k + 5 })),
];
const cellOf = (s: Side, k: number) => CELLS.findIndex((c) => c.k === k && (c.s === s || c.s === 0));
const ODDS = [1, 4, 6, 4, 1].map((n) => n / 16);

const steps = (p: Position, d: number): number[] => {
  const { b, turn } = p;
  return d ? range(END, (k) => k).filter((k) => {
    if (!b[at(turn, k)] || k + d > END) return false;
    if (k + d === END) return true;
    if (b[at(turn, k + d)]) return false;
    return !(k + d === 8 && b[at(other(turn), 8)]);
  }) : [];
};
function go(p: Position, k: number, d: number): Position {
  const b = [...p.b];
  const { turn } = p;
  b[at(turn, k)]--;
  b[at(turn, k + d)]++;
  if (shared(k + d) && b[at(other(turn), k + d)]) {
    b[at(other(turn), k + d)] = 0;
    b[at(other(turn), 0)]++;
  }
  return { b, turn: FLOWERS.includes(k + d) ? turn : other(turn), n: { roll: 1, d: 0 } };
}
const worth = (b: number[]) => {
  let sum = 0;
  for (const s of [1, 2] as Side[]) for (let k = 1; k <= END; k++) {
    const n = b[at(s, k)];
    if (!n) continue;
    let value = k * 10 + (k === END ? 25 : 0) + (k === 8 ? 22 : 0);
    // Pieces in the shared row can be sent back by those behind them.
    if (shared(k) && k !== 8) for (let d = 1; d < 5; d++) if (b[at(other(s), k - d)]) value -= ODDS[d] * k * 9;
    sum += (s === 2 ? 1 : -1) * n * value;
  }
  return sum;
};
/** Average value for side 2 over all throws. */
function expect(p: Position, depth: number): number {
  if (p.b[at(1, END)] === MEN) return -5000;
  if (p.b[at(2, END)] === MEN) return 5000;
  if (!depth) return worth(p.b) + (p.turn === 2 ? 12 : -12);
  let sum = 0;
  ODDS.forEach((odds, d) => {
    const list = steps(p, d);
    const values = list.length ? list.map((k) => expect(go(p, k, d), depth - 1)) : [expect({ b: p.b, turn: other(p.turn), n: p.n }, depth - 1)];
    sum += odds * (p.turn === 2 ? Math.max(...values) : Math.min(...values));
  });
  return sum;
}

export const game: Duel = {
  width: 8,
  height: 5.4,
  cells: [
    ...CELLS.map(({ s, k }) => { const [x, y] = spot(s || 1, k); return { x, y: y + 1.2, kind: k === 0 || k === END ? 'yard' : 'sq' }; }),
    ...range(4, (k) => ({ x: 2 + k, y: 0.05, kind: 'die' })),
  ],
  open: () => {
    const b = Array<number>(32).fill(0);
    b[at(1, 0)] = b[at(2, 0)] = MEN;
    return { b, turn: 1, n: { roll: 1, d: 0 } };
  },
  chance(p, random) {
    if (!p.n.roll) return false;
    const bits = range(4, () => (random() < 0.5 ? 1 : 0));
    Object.assign(p.n, { roll: 0, d: bits[0] + bits[1] + bits[2] + bits[3], bits: bits[0] + bits[1] * 2 + bits[2] * 4 + bits[3] * 8 });
    return true;
  },
  moves(p) {
    if (p.n.roll) return [];
    const list: Move[] = steps(p, p.n.d).map((k) => {
      const hit = shared(k + p.n.d) && p.b[at(other(p.turn), k + p.n.d)];
      const path = [cellOf(p.turn, k), cellOf(p.turn, k + p.n.d)];
      return hit ? { path, take: [path[1]] } : { path };
    });
    return list.length ? list : [{ path: [], name: 'pass' }];
  },
  play: (p, move) => (move.path.length ? go(p, CELLS[move.path[0]].k, p.n.d) : { b: p.b, turn: other(p.turn), n: { ...p.n, roll: 1 } }),
  result: (p) => (p.b[at(1, END)] === MEN ? 1 : p.b[at(2, END)] === MEN ? 2 : null),
  worth: (p) => worth(p.b),
  depth: { easy: 1, medium: 1, hard: 1 },
  pace: 800,
  think(p, level, random) {
    const depth = level === 'hard' ? 2 : 0;
    const sign = p.turn === 2 ? 1 : -1;
    const moves = game.moves(p).map((move) => ({ move, value: move.path.length ? sign * expect(game.play(p, move), depth) + (level === 'hard' ? 0 : random() * 25) : 0 }));
    return moves.reduce((a, b) => (b.value > a.value ? b : a)).move;
  },
  look(p, i) {
    if (i >= CELLS.length) {
      const up = ((p.n.bits ?? 0) >> (i - CELLS.length)) & 1;
      return { c: `full ${up ? 'up' : ''}`, t: '', off: true };
    }
    const { s, k } = CELLS[i];
    const owner = s || (p.b[at(1, k)] ? 1 : p.b[at(2, k)] ? 2 : 0);
    const n = owner ? p.b[at(owner, k)] : 0;
    const bloom = FLOWERS.includes(k) ? 'bloom' : '';
    return { c: `${n ? `s${owner}` : ''} ${bloom} ${k === END ? 'goal' : ''} ${(k + (s === 0 ? 1 : 0)) % 2 ? 'alt' : ''}`, t: (k === 0 || k === END) && n ? String(n) : '' };
  },
  tally: (p, s) => p.b[at(s, END)],
};
export { steps };
