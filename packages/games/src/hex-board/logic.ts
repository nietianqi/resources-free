import { next, range, type Duel, type Side } from '../boards/duel.ts';

export const SIZE = 8;
const S = SIZE;
const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < S && y < S ? y * S + x : -1);
export const NEXT = range(S * S, (i) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].map(([dx, dy]) => at((i % S) + dx, Math.floor(i / S) + dy)).filter((k) => k >= 0));
/** Cells two apart that share two free neighbours: the other side cannot cut them. */
const BRIDGE = range(S * S, (i) => [[1, 1], [-1, -1], [2, -1], [-2, 1], [1, -2], [-1, 2]].map(([dx, dy]) => at((i % S) + dx, Math.floor(i / S) + dy)).filter((k) => k >= 0).map((k) => [k, ...NEXT[i].filter((m) => NEXT[k].includes(m))]));
/** Side 1 joins top and bottom, side 2 left and right. */
const line = (i: number, side: Side) => (side === 1 ? Math.floor(i / S) : i % S);

/** Steps still missing to join both edges, bridges counted as joined. */
export function distance(b: number[], side: Side): number {
  const dist = Array<number>(S * S).fill(99);
  const rings: number[][] = [[], [], [], [], [], [], [], [], [], [], []];
  const reach = (i: number, d: number) => {
    if (b[i] && b[i] !== side) return;
    const cost = d + (b[i] === side ? 0 : 1);
    if (cost < dist[i] && cost < rings.length) {
      dist[i] = cost;
      rings[cost].push(i);
    }
  };
  for (let i = 0; i < S * S; i++) if (line(i, side) === 0) reach(i, 0);
  for (let d = 0; d < rings.length; d++) {
    for (let k = 0; k < rings[d].length; k++) {
      const i = rings[d][k];
      if (dist[i] !== d) continue;
      if (line(i, side) === S - 1) return d;
      for (const to of NEXT[i]) reach(to, d);
      for (const [to, m, n] of BRIDGE[i]) if (!b[m] && !b[n]) reach(to, d);
    }
  }
  return 20;
}
export function joined(b: number[], side: Side): boolean {
  const seen = new Set(range(S * S, (i) => i).filter((i) => line(i, side) === 0 && b[i] === side));
  for (const i of seen) {
    if (line(i, side) === S - 1) return true;
    for (const k of NEXT[i]) if (b[k] === side) seen.add(k);
  }
  return false;
}
const H = 0.866;
const mid = (i: number) => [(i % S) + Math.floor(i / S) / 2 + 0.9, Math.floor(i / S) * H + 0.95];
const hex = (x: number, y: number, r: number) => range(6, (k) => `${(x + Math.sin((k * Math.PI) / 3) * r).toFixed(3)} ${(y - Math.cos((k * Math.PI) / 3) * r).toFixed(3)}`).join('L');
const [a, c, d, e] = [mid(0), mid(S - 1), mid(S * S - 1), mid(S * S - S)];
const band = (p: number[], q: number[], dx: number, dy: number, color: string) => `<path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}L${q[0] + dx} ${q[1] + dy}L${p[0] + dx} ${p[1] + dy}z" fill="${color}" stroke="${color}" stroke-width=".3" stroke-linejoin="round"/>`;

export const game: Duel = {
  width: S * 1.5 + 0.3,
  height: (S - 1) * H + 1.9,
  cells: range(S * S, (i) => ({ x: mid(i)[0] - 0.5, y: mid(i)[1] - 0.5 })),
  art: band(a, c, 0.1, -0.62, 'var(--a)') + band(e, d, -0.1, 0.62, 'var(--a)') + band(a, e, -0.62, 0.1, 'var(--b)') + band(c, d, 0.62, -0.1, 'var(--b)') + range(S * S, (i) => `<path d="M${hex(mid(i)[0], mid(i)[1], 0.57)}z" fill="var(--sq)" stroke="var(--line)" stroke-width=".04"/>`).join(''),
  open: () => ({ b: Array<number>(S * S).fill(0), turn: 1, n: {} }),
  moves: (p) => p.b.flatMap((v, i) => (v ? [] : [{ path: [i] }])).sort((x, y) => Math.abs(mid(x.path[0])[0] - mid(28)[0]) - Math.abs(mid(y.path[0])[0] - mid(28)[0])),
  play(p, move) {
    const q = next(p);
    q.b[move.path[0]] = p.turn;
    return q;
  },
  result: (p) => (joined(p.b, p.turn === 1 ? 2 : 1) ? (p.turn === 1 ? 2 : 1) : null),
  worth(p) {
    let sum = (distance(p.b, 1) - distance(p.b, 2)) * 100;
    p.b.forEach((v, i) => {
      if (!v) return;
      const centre = 6 - Math.abs((i % S) - 3.5) - Math.abs(Math.floor(i / S) - 3.5);
      sum += v === 2 ? centre : -centre;
    });
    return sum;
  },
  depth: { easy: 1, medium: 1, hard: 3 },
  look: (p, i) => ({ c: p.b[i] ? `s${p.b[i]}` : '' }),
};
