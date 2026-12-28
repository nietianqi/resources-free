import type { Random } from '@gp/game-sdk';

export type Mark = 0 | 1 | 2;
export type Level = 'easy' | 'medium' | 'hard';
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export const winner = (board: Mark[]): { who: Mark; line: number[] } | null => {
  const line = LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]);
  return line ? { who: board[line[0]], line } : null;
};
export const free = (board: Mark[]): number[] => board.flatMap((mark, i) => (mark ? [] : [i]));

/** Best result the side to move can force: 10 or less for a win, 0 for a draw, below zero for a loss. Faster wins count more. */
export function outlook(board: Mark[], who: Mark): number {
  if (winner(board)) return -1 - free(board).length;
  const cells = free(board);
  if (!cells.length) return 0;
  return Math.max(...cells.map((cell) => {
    const next = [...board];
    next[cell] = who;
    return -outlook(next, (3 - who) as Mark);
  }));
}
/** Easy plays anywhere, medium looks perfectly at two moves out of three, hard never makes a mistake. */
export function chooseCell(board: Mark[], who: Mark, level: Level, random: Random): number {
  const cells = free(board);
  const any = () => cells[Math.floor(random() * cells.length)];
  if (level === 'easy') {
    // Even an easy opponent takes a win that lies on the table.
    return cells.find((cell) => winner(board.map((mark, i) => (i === cell ? who : mark)))?.who === who) ?? any();
  }
  if (level === 'medium' && random() < 1 / 3) return any();
  if (cells.length === 9) return any();
  const rated = cells.map((cell) => ({ cell, value: -outlook(board.map((mark, i) => (i === cell ? who : mark)), (3 - who) as Mark) }));
  const top = Math.max(...rated.map((r) => r.value));
  const best = rated.filter((r) => r.value === top);
  return best[Math.floor(random() * best.length)].cell;
}
