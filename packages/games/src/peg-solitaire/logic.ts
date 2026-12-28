export type Level = 'easy' | 'medium' | 'hard';
/** o is a peg, . an empty hole, a space lies outside the board. */
export const BOARDS: Record<Level, string[]> = {
  easy: ['  ...  ', '  .o.  ', '...o...', '.ooooo.', '...o...', '  .o.  ', '  ...  '],
  medium: ['  ...  ', '  .o.  ', '..ooo..', '.ooooo.', 'ooooooo', '  ...  ', '  ...  '],
  hard: ['  ooo  ', '  ooo  ', 'ooooooo', 'ooo.ooo', 'ooooooo', '  ooo  ', '  ooo  '],
};
export const SIZE = 7;
/** null lies outside, true is a peg. */
export type Board = (boolean | null)[];
export const create = (level: Level): Board => [...BOARDS[level].join('')].map((c) => (c === ' ' ? null : c === 'o'));
export const pegs = (board: Board): number => board.filter(Boolean).length;
/** Holes a peg can jump to. */
export function targets(board: Board, from: number): number[] {
  if (!board[from]) return [];
  const row = Math.floor(from / SIZE);
  const col = from % SIZE;
  return [[0, 1], [0, -1], [1, 0], [-1, 0]].flatMap(([dr, dc]) => {
    const [r, c] = [row + dr * 2, col + dc * 2];
    const to = r * SIZE + c;
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[(from + to) / 2] && board[to] === false ? [to] : [];
  });
}
export function jump(board: Board, from: number, to: number): Board {
  const next = [...board];
  next[from] = false;
  next[(from + to) / 2] = false;
  next[to] = true;
  return next;
}
export const isStuck = (board: Board): boolean => board.every((_, i) => !targets(board, i).length);
/** A list of jumps that leaves one peg, or null when there is none within the limit. */
export function solve(start: Board, limit = 400_000): [number, number][] | null {
  const seen = new Set<string>();
  const path: [number, number][] = [];
  const go = (board: Board, left: number): boolean => {
    if (left === 1) return true;
    const key = board.map((peg) => (peg ? 1 : 0)).join('');
    if (seen.has(key) || seen.size > limit) return false;
    seen.add(key);
    for (let from = 0; from < board.length; from++) for (const to of targets(board, from)) {
      path.push([from, to]);
      if (go(jump(board, from, to), left - 1)) return true;
      path.pop();
    }
    return false;
  };
  return go(start, pegs(start)) ? path : null;
}
