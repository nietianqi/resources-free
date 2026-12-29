import type { Random } from '@gp/game-sdk';
import { shortest } from '../sketch/search.ts';
import type { Level } from '../sketch/sketch.ts';

export const [W, H] = [4, 5];
export interface Piece { w: number; h: number }
export interface Puzzle { pieces: Piece[]; start: number[]; steps: number }
/** Drawings of the boards. Equal letters are one block, A is the large one, dots are empty. The number is the shortest way in steps of one square. */
export const BOARDS: Record<Level, [string, number][]> = {
  easy: [
    ['IH../AADD/AACC/GJFE/BBFE', 30],
    ['BB.G/.HAA/JIAA/DCEF/DCEF', 27],
    ['HJCC/AAEF/AAEF/G..I/DDBB', 27],
    ['G..J/AABB/AACF/DECF/DEHI', 27],
    ['.IBB/EAAF/EAAF/CJGD/C.HD', 19],
    ['IBB./GCAA/FCAA/FDEH/.DEJ', 32],
    ['AABB/AACC/ED.F/ED.F/JIHG', 34],
  ],
  medium: [
    ['FAA./FAAG/.BBJ/HIED/CCED', 68],
    ['ID.J/CDAA/CGAA/H.EF/BBEF', 65],
    ['AAGD/AAJD/..CI/FECH/FEBB', 68],
    ['.IAA/.GAA/DJCE/DFCE/HFBB', 65],
    ['GAAH/JAAE/DDIE/.CCF/BB.F', 56],
    ['E.BB/EAAI/DAA./DHJF/CCGF', 53],
    ['.GJI/CDAA/CDAA/EFBB/EFH.', 52],
    ['BBAA/G.AA/EFI./EFHD/JCCD', 48],
    ['AABB/AAIG/.DD./FHJE/FCCE', 59],
    ['IDDF/EAAF/EAA./H.BB/CCJG', 68],
    ['BBHI/AADD/AAFE/..FE/GCCJ', 48],
    ['.CCE/AA.E/AAHG/FBBJ/FDDI', 63],
    ['JCCF/AAGF/AA../HDDE/BBIE', 67],
    ['DGJH/DAAC/EAAC/EI.F/BB.F', 50],
  ],
  hard: [
    ['BAAC/BAAC/DFFE/DGHE/I..J', 116],
    ['BAAC/BAAC/DEEF/DGHF/I..J', 116],
    ['.AAF/DAAF/DJBB/GECC/HEI.', 110],
    ['AAIE/AAJE/G.DF/BBDF/CC.H', 121],
    ['AAH./AAFE/I.FE/BBDD/JGCC', 95],
    ['CAAD/CAAD/FJHI/FEBB/GE..', 91],
    ['AAEI/AAEF/.GJF/DCCH/D.BB', 98],
    ['.AAE/HAAE/F.DD/FJCC/IGBB', 117],
    ['FEAA/FEAA/DDIH/J.CC/.BBG', 84],
    ['FAAI/FAAH/BB.G/ED.J/EDCC', 147],
    ['EAAJ/EAA./.IDF/CGDF/CBBH', 95],
    ['IFAA/.FAA/HDDE/GCCE/.JBB', 133],
    ['FEAA/FEAA/.GJI/.CCD/BBHD', 90],
    ['FGAA/FHAA/JDE./CDEI/C.BB', 89],
  ],
};
export function parse(text: string): { pieces: Piece[]; start: number[] } {
  const cells = [...text.replaceAll('/', '')];
  const names = [...new Set(cells)].filter((c) => c !== '.').sort();
  const spots = names.map((name) => cells.flatMap((c, i) => (c === name ? [i] : [])));
  return { pieces: spots.map((own) => ({ w: (own.at(-1)! % W) - (own[0] % W) + 1, h: Math.floor(own.at(-1)! / W) - Math.floor(own[0] / W) + 1 })), start: spots.map((own) => own[0]) };
}
export const cellsOf = ({ w, h }: Piece, at: number): number[] => Array.from({ length: w * h }, (_, k) => at + (k % w) + Math.floor(k / w) * W);
export const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** The board after one block has moved by one square, or null. */
export function move(pieces: Piece[], s: number[], i: number, dx: number, dy: number): number[] | null {
  const { w, h } = pieces[i];
  const [x, y] = [(s[i] % W) + dx, Math.floor(s[i] / W) + dy];
  if (x < 0 || y < 0 || x + w > W || y + h > H) return null;
  const to = y * W + x;
  const mine = new Set(cellsOf(pieces[i], to));
  if (pieces.some((p, j) => j !== i && cellsOf(p, s[j]).some((c) => mine.has(c)))) return null;
  return s.map((v, j) => (j === i ? to : v));
}
export const GOAL = 3 * W + 1;
export const solved = (_: Puzzle, s: number[]): boolean => s[0] === GOAL;
export function solve(pieces: Piece[], s: number[]): number[][] | null {
  // Every block is a pattern of bits. That makes the search fast enough for a hint.
  const shape = pieces.map((p) => cellsOf(p, 0).reduce((bits, c) => bits | (1 << c), 0));
  const kind = pieces.map(({ w, h }) => (w - 1) * 2 + h - 1);
  // Blocks of the same shape can trade places without changing the puzzle.
  const key = (v: number[]) => {
    const places = [0, 0, 0, 0];
    v.forEach((at, i) => (places[kind[i]] |= 1 << at));
    return String.fromCharCode(places[0] & 1023, places[0] >> 10, places[1] & 1023, places[1] >> 10, places[2] & 1023, places[2] >> 10, v[0]);
  };
  const next = (v: number[]) => {
    const full = v.reduce((bits, at, i) => bits | (shape[i] << at), 0);
    const out: number[][] = [];
    v.forEach((at, i) => {
      const rest = full & ~(shape[i] << at);
      const { w, h } = pieces[i];
      const [x, y] = [at % W, Math.floor(at / W)];
      const go = (to: number) => {
        if (rest & (shape[i] << to)) return;
        const moved = [...v];
        moved[i] = to;
        out.push(moved);
      };
      if (x + w < W) go(at + 1);
      if (x) go(at - 1);
      if (y + h < H) go(at + W);
      if (y) go(at - W);
    });
    return out;
  };
  return shortest(s, key, next, (v) => v[0] === GOAL);
}
export function make(level: Level, random: Random): Puzzle {
  const list = BOARDS[level];
  const [text, steps] = list[Math.floor(random() * list.length)];
  return { ...parse(text), steps };
}
