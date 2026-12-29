import { next, other, range, type Duel } from '../boards/duel.ts';

/** x + 4y + 16z. All 76 lines of four through the cube. */
export const LINES: number[][] = (() => {
  const out: number[][] = [];
  for (let i = 0; i < 64; i++) {
    const [x, y, z] = [i % 4, (i >> 2) % 4, i >> 4];
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      if (dz * 9 + dy * 3 + dx <= 0) continue;
      const end = [x + dx * 3, y + dy * 3, z + dz * 3];
      if (end.every((v) => v >= 0 && v < 4)) out.push(range(4, (k) => x + dx * k + (y + dy * k) * 4 + (z + dz * k) * 16));
    }
  }
  return out;
})();
const THROUGH = range(64, (i) => LINES.filter((line) => line.includes(i)));
const VALUE = [0, 1, 8, 60, 9999];

export const game: Duel = {
  width: 9,
  height: 9.6,
  // The four floors lie next to each other: 1 and 2 on top, 3 and 4 below.
  cells: range(64, (i) => ({ x: (i % 4) + ((i >> 4) % 2) * 4.8 + 0.1, y: ((i >> 2) % 4) + (i >> 5) * 4.8 + 0.7, kind: 'sq' })),
  art: range(4, (z) => `<text x="${(z % 2) * 4.8 + 0.12}" y="${(z >> 1) * 4.8 + 0.54}" font-size=".46" font-weight="700" fill="var(--muted)">${z + 1}</text>`).join(''),
  open: () => ({ b: Array<number>(64).fill(0), turn: 1, n: {} }),
  moves: (p) => p.b.flatMap((v, i) => (v ? [] : [{ path: [i] }])).sort((a, b) => THROUGH[b.path[0]].length - THROUGH[a.path[0]].length),
  play(p, move) {
    const q = next(p, undefined, { at: move.path[0] });
    q.b[move.path[0]] = p.turn;
    return q;
  },
  result(p) {
    if (p.n.at !== undefined && THROUGH[p.n.at].some((line) => line.every((i) => p.b[i] === p.b[p.n.at]))) return other(p.turn);
    return p.b.includes(0) ? null : 0;
  },
  worth(p) {
    let sum = 0;
    for (const line of LINES) {
      let [a, z] = [0, 0];
      for (const i of line) if (p.b[i] === 1) a++;
      else if (p.b[i] === 2) z++;
      if (!a) sum += VALUE[z] * (z === 3 && p.turn === 2 ? 20 : 1);
      if (!z) sum -= VALUE[a] * (a === 3 && p.turn === 1 ? 20 : 1);
    }
    return sum;
  },
  depth: { easy: 1, medium: 2, hard: 4 },
  look(p, i) {
    const won = p.b[i] && THROUGH[i].some((line) => line.every((k) => p.b[k] === p.b[i]));
    return { c: `${p.b[i] ? `s${p.b[i]}` : ''} ${((i % 4) + ((i >> 2) % 4)) % 2 ? 'alt' : ''} ${won ? 'won' : ''}` };
  },
};
