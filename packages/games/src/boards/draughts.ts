import { count, near, next, other, squares, type Duel, type Move } from './duel.ts';

export interface Rules {
  size: number;
  /** Rows of men on each side and empty rows behind them. */
  rows: number;
  behind: number;
  /** Lines the pieces use: diagonal or straight. */
  ways: [number, number][];
  /** Whether men also capture backwards. */
  back: boolean;
}
export const QUIET = 50;
/** Draughts with flying kings where the longest capture has to be played. 1 and 2 are men, 3 and 4 kings. */
export function draughts(rules: Rules): Duel {
  const { size, ways } = rules;
  const diagonal = ways[0][0] !== 0 && ways[0][1] !== 0;
  const side = (v: number) => (v ? (v % 2 ? 1 : 2) : 0);
  const forward = (v: number, dy: number) => (v === 1 ? dy : v === 2 ? -dy : -1);
  const dark = (i: number) => (Math.floor(i / size) + (i % size)) % 2 === 1;
  const far = (v: number, i: number) => (v === 1 ? i < size : v === 2 && i >= size * (size - 1));

  function captures(b: number[], start: number, piece: number, out: Move[]): void {
    const go = (i: number, path: number[], take: number[]) => {
      let more = false;
      for (const [dx, dy] of ways) {
        if (piece < 3 && !rules.back && forward(piece, dy) > 0) continue;
        let k = near(i, dx, dy, size, size);
        // Captured pieces stay on a diagonal board until the end of the move, on a straight one they go at once.
        const free = (c: number) => !b[c] || c === start || (!diagonal && take.includes(c));
        if (piece > 2) while (k >= 0 && free(k)) k = near(k, dx, dy, size, size);
        if (k < 0 || free(k) || take.includes(k) || side(b[k]) === side(piece)) continue;
        const over = k;
        for (k = near(k, dx, dy, size, size); k >= 0 && free(k); k = near(k, dx, dy, size, size)) {
          more = true;
          go(k, [...path, k], [...take, over]);
          if (piece < 3) break;
        }
      }
      if (!more && take.length) out.push({ path, take });
    };
    go(start, [start], []);
  }
  return {
    width: size,
    height: size,
    cells: squares(size, size),
    open: () => {
      const b = Array<number>(size * size).fill(0);
      b.forEach((_, i) => {
        const row = Math.floor(i / size);
        if (diagonal && !dark(i)) return;
        if (row >= rules.behind && row < rules.behind + rules.rows) b[i] = 2;
        if (row < size - rules.behind && row >= size - rules.behind - rules.rows) b[i] = 1;
      });
      return { b, turn: 1, n: { q: 0 } };
    },
    moves(p) {
      const taking: Move[] = [];
      p.b.forEach((v, i) => side(v) === p.turn && captures(p.b, i, v, taking));
      if (taking.length) {
        const most = Math.max(...taking.map((m) => m.take!.length));
        const seen = new Set<string>();
        return taking.filter((m) => {
          const key = `${m.path}`;
          if (m.take!.length < most || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      }
      const out: Move[] = [];
      p.b.forEach((v, i) => {
        if (side(v) !== p.turn) return;
        for (const [dx, dy] of ways) {
          if (v < 3 && (forward(v, dy) > 0 || (diagonal && forward(v, dy) >= 0))) continue;
          for (let k = near(i, dx, dy, size, size); k >= 0 && !p.b[k]; k = near(k, dx, dy, size, size)) {
            out.push({ path: [i, k] });
            if (v < 3) break;
          }
        }
      });
      return out;
    },
    play(p, move) {
      const from = move.path[0];
      const to = move.path[move.path.length - 1];
      const v = p.b[from];
      const q = next(p, undefined, { q: move.take || v < 3 ? 0 : p.n.q + 1 });
      q.b[from] = 0;
      for (const i of move.take ?? []) q.b[i] = 0;
      q.b[to] = far(v, to) ? v + 2 : v;
      return q;
    },
    result: (p) => (!p.b.some((v) => side(v) === p.turn) ? other(p.turn) : p.n.q >= QUIET ? 0 : null),
    worth(p) {
      let sum = 0;
      p.b.forEach((v, i) => {
        if (!v) return;
        const row = Math.floor(i / size);
        const up = v === 1 ? size - 1 - row : row;
        const centre = Math.min(i % size, size - 1 - (i % size));
        const value = v > 2 ? 320 : 100 + up * 3 + centre * 2 + (up === rules.behind && centre ? 4 : 0);
        sum += side(v) === 2 ? value : -value;
      });
      return sum + sum * 0.02 * (20 - p.b.filter(Boolean).length / 2);
    },
    depth: { easy: 1, medium: 2, hard: 7 },
    look: (p, i) => ({ c: `${p.b[i] ? `s${side(p.b[i])}` : ''} ${diagonal && dark(i) ? 'alt' : ''} ${p.b[i] > 2 ? 'king' : ''}`, t: p.b[i] > 2 ? '♛' : '' }),
    tally: (p, s) => count(p.b, s, s + 2),
  };
}
