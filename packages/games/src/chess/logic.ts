import type { Random } from '@gp/game-sdk';

/** Upper case is White (the player), lower case Black, '' an empty square. Square 0 is a8, 63 is h1. */
export type Board = string[];
export type Level = 'easy' | 'medium' | 'hard';
export interface Position {
  board: Board;
  white: boolean;
  /** Castling still allowed: any of KQkq. */
  castling: string;
  /** The square a pawn has just jumped over, or -1. */
  passing: number;
  /** Half moves since the last capture or pawn move. */
  quiet: number;
}
export interface Move { from: number; to: number; piece: string; taken: string; promote?: string; special?: 'castle' | 'passing' }

export const opening = (): Position => ({
  board: [...'rnbqkbnrpppppppp', ...Array<string>(32).fill(''), ...'PPPPPPPPRNBQKBNR'], white: true, castling: 'KQkq', passing: -1, quiet: 0,
});
export const isWhite = (piece: string): boolean => piece !== '' && piece < 'a';
export const squareName = (square: number): string => 'abcdefgh'[square % 8] + (8 - (square >> 3));

const STRAIGHT = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const JUMPS = [[1, 2], [1, -2], [-1, 2], [-1, -2], [2, 1], [2, -1], [-2, 1], [-2, -1]];
const ALL = [...STRAIGHT, ...DIAGONAL];
const STEPS: Record<string, number[][]> = { n: JUMPS, b: DIAGONAL, r: STRAIGHT, q: ALL, k: ALL };
/** Every line a piece can follow from every square, so that the search does no arithmetic on rows and columns. */
const LINES: Record<string, number[][][]> = Object.fromEntries(Object.entries(STEPS).map(([piece, steps]) => [piece, Array.from({ length: 64 }, (_, square) =>
  steps.map(([dr, dc]) => {
    const line: number[] = [];
    for (let r = (square >> 3) + dr, c = (square % 8) + dc; r >= 0 && r < 8 && c >= 0 && c < 8; r += dr, c += dc) {
      line.push(r * 8 + c);
      if (piece === 'n' || piece === 'k') break;
    }
    return line;
  }).filter((line) => line.length))]));

export function attacked(board: Board, square: number, byWhite: boolean): boolean {
  const own = (piece: string) => (byWhite ? piece.toUpperCase() : piece);
  for (const [to] of LINES.n[square]) if (board[to] === own('n')) return true;
  for (const [to] of LINES.k[square]) if (board[to] === own('k')) return true;
  for (const [piece, lines] of [['r', LINES.r[square]], ['b', LINES.b[square]]] as const) {
    for (const line of lines) {
      const hit = line.find((to) => board[to]);
      if (hit !== undefined && (board[hit] === own(piece) || board[hit] === own('q'))) return true;
    }
  }
  const row = (square >> 3) + (byWhite ? 1 : -1);
  if (row < 0 || row > 7) return false;
  const col = square % 8;
  return (col > 0 && board[row * 8 + col - 1] === own('p')) || (col < 7 && board[row * 8 + col + 1] === own('p'));
}
export const inCheck = ({ board }: Position, white: boolean): boolean => attacked(board, board.indexOf(white ? 'K' : 'k'), !white);

/** Moves by the rules of each piece. They may still leave the own king in check. */
function loose(p: Position, onlyCaptures = false): Move[] {
  const { board, white } = p;
  const moves: Move[] = [];
  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || isWhite(piece) !== white) continue;
    const kind = piece.toLowerCase();
    if (kind === 'p') {
      const step = white ? -8 : 8;
      const last = white ? 0 : 7;
      const add = (to: number, taken: string, special?: 'passing') => {
        if (to >> 3 === last) for (const to4 of 'qrbn') moves.push({ from, to, piece, taken, promote: white ? to4.toUpperCase() : to4 });
        else moves.push({ from, to, piece, taken, special });
      };
      if (!board[from + step] && (!onlyCaptures || (from + step) >> 3 === last)) {
        add(from + step, '');
        if (from >> 3 === (white ? 6 : 1) && !board[from + 2 * step] && !onlyCaptures) add(from + 2 * step, '');
      }
      for (const side of [-1, 1]) {
        const col = (from % 8) + side;
        if (col < 0 || col > 7) continue;
        const to = from + step + side;
        if (board[to] ? isWhite(board[to]) !== white : to === p.passing) add(to, board[to] || (white ? 'p' : 'P'), board[to] ? undefined : 'passing');
      }
      continue;
    }
    for (const line of LINES[kind][from]) {
      for (const to of line) {
        const taken = board[to];
        if (taken ? isWhite(taken) !== white : !onlyCaptures) moves.push({ from, to, piece, taken });
        if (taken) break;
      }
    }
    if (kind === 'k' && !onlyCaptures) {
      const home = white ? 60 : 4;
      if (from !== home || attacked(board, home, !white)) continue;
      const can = (right: string, free: number[], safe: number) => p.castling.includes(right) && free.every((s) => !board[s]) && !attacked(board, safe, !white);
      if (can(white ? 'K' : 'k', [home + 1, home + 2], home + 1)) moves.push({ from, to: home + 2, piece, taken: '', special: 'castle' });
      if (can(white ? 'Q' : 'q', [home - 1, home - 2, home - 3], home - 1)) moves.push({ from, to: home - 2, piece, taken: '', special: 'castle' });
    }
  }
  return moves;
}
const CORNERS: Record<number, string> = { 0: 'q', 7: 'k', 56: 'Q', 63: 'K', 4: 'kq', 60: 'KQ' };
export function play(p: Position, move: Move): Position {
  const board = p.board.slice();
  board[move.from] = '';
  board[move.to] = move.promote ?? move.piece;
  if (move.special === 'passing') board[move.to + (p.white ? 8 : -8)] = '';
  if (move.special === 'castle') {
    const right = move.to > move.from;
    board[right ? move.to - 1 : move.to + 1] = board[right ? move.to + 1 : move.to - 2];
    board[right ? move.to + 1 : move.to - 2] = '';
  }
  let castling = p.castling;
  for (const square of [move.from, move.to]) for (const right of castling ? CORNERS[square] ?? '' : '') castling = castling.replace(right, '');
  const pawn = move.piece === 'P' || move.piece === 'p';
  return {
    board, white: !p.white, castling,
    passing: pawn && Math.abs(move.to - move.from) === 16 ? (move.to + move.from) / 2 : -1,
    quiet: pawn || move.taken ? 0 : p.quiet + 1,
  };
}
export const legalMoves = (p: Position): Move[] => loose(p).filter((move) => !inCheck(play(p, move), p.white));

export const keyOf = (p: Position): string => `${p.board.map((piece) => piece || '.').join('')}${p.white ? 'w' : 'b'}${p.castling}${p.passing}`;
/** Neither side has enough pieces left for a mate: bare kings, or one knight or bishop besides them. */
export function tooFew(board: Board): boolean {
  const rest = board.filter((piece) => piece && piece !== 'K' && piece !== 'k');
  return rest.length === 0 || (rest.length === 1 && 'nbNB'.includes(rest[0]));
}
export type Ending = 'mate' | 'stalemate' | 'repeat' | 'quiet' | 'few';
/** history holds keyOf() for every position so far, this one included. */
export function ending(p: Position, history: string[]): Ending | null {
  if (!legalMoves(p).length) return inCheck(p, p.white) ? 'mate' : 'stalemate';
  if (tooFew(p.board)) return 'few';
  if (p.quiet >= 100) return 'quiet';
  const key = keyOf(p);
  return history.filter((old) => old === key).length >= 3 ? 'repeat' : null;
}

const VALUE: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const middle = (square: number) => 3.5 - Math.max(Math.abs((square % 8) - 3.5), Math.abs((square >> 3) - 3.5));
/** What a piece is worth on its square, seen from White's side of the board. */
function placed(kind: string, square: number, late: boolean): number {
  const row = 7 - (square >> 3);
  const col = square % 8;
  switch (kind) {
    case 'p': return (late ? row * row * 3 : row * 4) + (col === 3 || col === 4 ? row * 6 : 0) - (row === 1 && (col === 3 || col === 4) ? 18 : 0);
    case 'n': return middle(square) * 16 - 24;
    case 'b': return middle(square) * 8 - (row === 0 ? 12 : 0);
    case 'r': return row === 6 ? 18 : col === 3 || col === 4 ? 6 : 0;
    case 'q': return middle(square) * 3;
    default: return late ? middle(square) * 14 : row === 0 ? (col > 5 || col < 3 ? 28 : 0) : -28 * row;
  }
}
const pack = (late: boolean) => Object.fromEntries('pnbrqk'.split('').map((kind) => [kind, Array.from({ length: 64 }, (_, s) => VALUE[kind] + placed(kind, s, late))]));
const EARLY = pack(false);
const LATE = pack(true);
/** Positive when the side to move is better off. */
export function evaluate({ board, white }: Position): number {
  let heavy = 0;
  for (const piece of board) if (piece && !'pPkK'.includes(piece)) heavy += VALUE[piece.toLowerCase()];
  const table = heavy < 2700 ? LATE : EARLY;
  let score = 0;
  for (let square = 0; square < 64; square++) {
    const piece = board[square];
    if (!piece) continue;
    if (piece < 'a') score += table[piece.toLowerCase()][square];
    else score -= table[piece][square ^ 56];
  }
  return white ? score : -score;
}
class OutOfTime extends Error {}
const MATE = 100_000;
const order = (moves: Move[]) => moves
  .map((move) => ({ move, worth: (move.taken ? 10 * VALUE[move.taken.toLowerCase()] - VALUE[move.piece.toLowerCase()] + 1000 : 0) + (move.promote ? VALUE[move.promote.toLowerCase()] : 0) }))
  .sort((a, b) => b.worth - a.worth).map(({ move }) => move);

/** Looks ahead one move deeper at a time until the time or the depth is used up. */
export function chooseMove(p: Position, level: Level, random: Random, history: string[] = [], budget = 900, now: () => number = () => performance.now()): Move {
  const depth = level === 'easy' ? 1 : level === 'medium' ? 2 : 5;
  const until = now() + budget;
  let nodes = 0;
  const calm = (q: Position, alpha: number, beta: number, left: number): number => {
    if ((++nodes & 511) === 0 && now() > until) throw new OutOfTime();
    const still = evaluate(q);
    if (still >= beta || !left) return still;
    alpha = Math.max(alpha, still);
    for (const move of order(loose(q, true))) {
      if (move.taken === 'K' || move.taken === 'k') return MATE;
      alpha = Math.max(alpha, -calm(play(q, move), -beta, -alpha, left - 1));
      if (alpha >= beta) break;
    }
    return alpha;
  };
  const search = (q: Position, left: number, alpha: number, beta: number, ply: number): number => {
    if (left <= 0) return calm(q, alpha, beta, level === 'easy' ? 0 : 6);
    if ((++nodes & 511) === 0 && now() > until) throw new OutOfTime();
    if (q.quiet >= 100) return 0;
    let any = false;
    for (const move of order(loose(q))) {
      const next = play(q, move);
      if (inCheck(next, q.white)) continue;
      any = true;
      alpha = Math.max(alpha, -search(next, left - 1, -beta, -alpha, ply + 1));
      if (alpha >= beta) return alpha;
    }
    return any ? alpha : inCheck(q, q.white) ? ply - MATE : 0;
  };
  // The wobble keeps games different. On easy it is large enough to miss a good move.
  const wobble = level === 'easy' ? 120 : level === 'medium' ? 24 : 8;
  let list = legalMoves(p).map((move) => ({ move, extra: random() * wobble, score: 0 }));
  list = order(list.map((item) => item.move)).map((move) => list.find((item) => item.move === move)!);
  let best = list[0].move;
  try {
    for (let d = 1; d <= depth; d++) {
      let top = -Infinity;
      for (const item of list) {
        const next = play(p, item.move);
        const seen = history.filter((key) => key === keyOf(next)).length;
        const value = seen >= 2 ? 0 : -search(next, d - 1, -Infinity, -(top - item.extra), 1) - seen * 15;
        item.score = value + item.extra;
        if (item.score > top) top = item.score;
      }
      list.sort((a, b) => b.score - a.score);
      best = list[0].move;
      if (top > MATE / 2) break;
    }
  } catch (error) {
    if (!(error instanceof OutOfTime)) throw error;
  }
  return best;
}
