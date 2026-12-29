import type { Random } from '@gp/game-sdk';

export type Side = 1 | 2;
export type Level = 'easy' | 'medium' | 'hard';
/** b holds the cells, n any other numbers a game needs. */
export interface Position { b: number[]; turn: Side; n: Record<string, number> }
/** path lists the cells to tap. Two moves with the same path need a name, which becomes a button. */
export interface Move { path: number[]; take?: number[]; name?: string; v?: number }
/** A place on the board in board units. A flat cell is a square, others are drawn as spots. */
export interface Cell { x: number; y: number; w?: number; h?: number; kind?: string }
/** c holds s1 or s2 for the owner and any other classes, t the text, pile the pieces on one cell. */
export interface Look { c: string; t?: string; pile?: number; off?: boolean }
export interface Duel {
  width: number;
  height: number;
  cells: Cell[];
  /** SVG behind the cells. */
  art?: string;
  open(): Position;
  moves(p: Position): Move[];
  /** Quicker list for the look-ahead, where a side may leave its king open. */
  fast?(p: Position): Move[];
  play(p: Position, move: Move): Position;
  /** The winner, 0 for a draw, or null while the game goes on. Without a move the side to move loses. */
  result(p: Position): Side | 0 | null;
  /** How good the position is for side 2, about 100 for one piece. */
  worth(p: Position): number;
  /** Look-ahead in moves for each level. */
  depth: Record<Level, number>;
  look(p: Position, cell: number): Look;
  /** Shown next to the names, for example the pieces left. */
  tally?(p: Position, side: Side): string | number;
  /** The computer looks further while the last move was a capture. */
  quiet?(p: Position): boolean;
  /** Throws dice into the position when they are needed, and says whether it did. */
  chance?(p: Position, random: Random): boolean;
  /** Pause before the computer moves in milliseconds. */
  pace?: number;
  /** Another way to choose a move, for games where counting ahead does not help. */
  think?(p: Position, level: Level, random: Random): Move;
}

export const other = (side: Side): Side => (side === 1 ? 2 : 1);
export const next = (p: Position, b: number[] = [...p.b], n: Record<string, number> = p.n): Position => ({ b, turn: other(p.turn), n });
export const count = (b: number[], ...what: number[]): number => b.reduce((sum, v) => sum + (what.includes(v) ? 1 : 0), 0);
export const range = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
/** Square cells row by row. */
export const squares = (w: number, h: number, kind = 'sq'): Cell[] => range(w * h, (i) => ({ x: i % w, y: Math.floor(i / w), kind }));
export const ALL: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
export const STRAIGHT = ALL.slice(0, 4);
/** Neighbour of cell i on a board w wide and h high, or -1 outside. */
export const near = (i: number, dx: number, dy: number, w: number, h: number): number => {
  const x = (i % w) + dx;
  const y = Math.floor(i / w) + dy;
  return x >= 0 && y >= 0 && x < w && y < h ? y * w + x : -1;
};

const WIN = 1e6;
class Late extends Error {}
/** Value of the position for the side to move. */
function search(game: Duel, p: Position, depth: number, low: number, high: number, ply: number, end: number): number {
  const done = game.result(p);
  if (done !== null) return done === 0 ? 0 : done === p.turn ? WIN - ply : ply - WIN;
  let best = -Infinity;
  const over = depth <= 0;
  if (over) {
    best = p.turn === 2 ? game.worth(p) : -game.worth(p);
    if (depth < -6 || best >= high || !game.quiet || game.quiet(p)) return best;
    // From here on only captures are tried, and nobody has to capture.
    low = Math.max(low, best);
  }
  if (performance.now() > end) throw new Late();
  let moves = game.fast ? game.fast(p) : game.moves(p);
  if (!moves.length) return ply - WIN;
  if (over) moves = moves.filter((move) => move.take);
  if (moves.length > 1) moves.sort((a, b) => (b.v ?? b.take?.length ?? 0) - (a.v ?? a.take?.length ?? 0));
  for (const move of moves) {
    const child = game.play(p, move);
    const same = child.turn === p.turn;
    const value = same ? search(game, child, depth - 1, low, high, ply + 1, end) : -search(game, child, depth - 1, -high, -low, ply + 1, end);
    if (value > best) best = value;
    if (value > low) low = value;
    if (low >= high) break;
  }
  return best;
}
/** Picks a move for the side to move. Looks one move further each round until the depth or the time is used up. */
export function choose(game: Duel, p: Position, level: Level, random: Random, budget = 700): Move {
  const moves = game.moves(p);
  if (moves.length === 1) return moves[0];
  if (level === 'easy' && random() < 0.35) return moves[Math.floor(random() * moves.length)];
  if (game.think) return game.think(p, level, random);
  const end = performance.now() + budget;
  // Equal moves come in a different order each time, so no two games are the same.
  let list = moves.map((move) => ({ move, value: random() }));
  list.sort((a, b) => a.value - b.value);
  for (let depth = 1; depth <= game.depth[level]; depth++) {
    const now: typeof list = [];
    try {
      let low = -Infinity;
      for (const { move } of list) {
        const child = game.play(p, move);
        const value = child.turn === p.turn ? search(game, child, depth - 1, low, Infinity, 1, end) : -search(game, child, depth - 1, -Infinity, -low, 1, end);
        now.push({ move, value });
        low = Math.max(low, value);
      }
    } catch (error) {
      if (!(error instanceof Late)) throw error;
      // The best move of the last round was tried first, so a better one found now still counts.
      if (now.length) list = [now.reduce((a, b) => (b.value > a.value ? b : a)), ...list];
      break;
    }
    list = now.sort((a, b) => b.value - a.value);
    if (Math.abs(list[0].value) > WIN / 2) break;
  }
  return list[0].move;
}
/** Plays random games to the end and keeps the move that wins most often (Monte Carlo tree search). */
export function sample(game: Duel, p: Position, rounds: number, random: Random, playout: (p: Position, random: Random) => Side | 0, budget = 1500): Move {
  interface Node { p: Position; move?: Move; kids: Node[]; left: Move[]; wins: number; n: number; up?: Node }
  const node = (at: Position, move?: Move, up?: Node): Node => ({ p: at, move, up, kids: [], left: game.result(at) === null ? game.moves(at) : [], wins: 0, n: 0 });
  const root = node(p);
  const end = performance.now() + budget;
  for (let i = 0; i < rounds && (i % 16 || performance.now() < end); i++) {
    let at = root;
    while (!at.left.length && at.kids.length) {
      const log = Math.log(at.n);
      let best = -1;
      let pick = at.kids[0];
      for (const kid of at.kids) {
        const value = kid.wins / kid.n + 0.7 * Math.sqrt(log / kid.n);
        if (value > best) [best, pick] = [value, kid];
      }
      at = pick;
    }
    if (at.left.length) {
      const [move] = at.left.splice(Math.floor(random() * at.left.length), 1);
      const kid = node(game.play(at.p, move), move, at);
      at.kids.push(kid);
      at = kid;
    }
    const won = game.result(at.p) ?? playout(at.p, random);
    for (let up: Node | undefined = at; up; up = up.up) {
      up.n++;
      // Wins are counted for the side that made the move into this node.
      if (won === 0) up.wins += 0.5;
      else if (up.up && won === up.up.p.turn) up.wins++;
    }
  }
  return root.kids.reduce((a, b) => (b.n > a.n ? b : a)).move!;
}
