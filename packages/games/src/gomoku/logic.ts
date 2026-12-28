import type { Random } from '@gp/game-sdk';

export const SIZE = 15;
export type Stone = 0 | 1 | 2;
export type Level = 'easy' | 'hard';

/** Every run of five cells on the board, and the runs that pass through each cell. */
export const LINES: number[][] = [];
const THROUGH: number[][][] = Array.from({ length: SIZE * SIZE }, () => []);
for (let y = 0; y < SIZE; y++)
  for (let x = 0; x < SIZE; x++)
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const ex = x + dx * 4;
      const ey = y + dy * 4;
      if (ex >= SIZE || ey < 0 || ey >= SIZE) continue;
      const line = [0, 1, 2, 3, 4].map((i) => (y + dy * i) * SIZE + x + dx * i);
      LINES.push(line);
      for (const cell of line) THROUGH[cell].push(line);
    }

export function winningLine(board: Stone[], cell: number): number[] | null {
  const stone = board[cell];
  return stone ? (THROUGH[cell].find((line) => line.every((c) => board[c] === stone)) ?? null) : null;
}

/** Worth of playing a cell, by how many own stones each open run already holds. */
const GAIN = [1, 14, 160, 2400, 1_000_000];
function gain(board: Stone[], cell: number, stone: Stone): number {
  let total = 0;
  for (const line of THROUGH[cell]) {
    let own = 0;
    let blocked = false;
    for (const c of line) {
      if (board[c] === stone) own++;
      else if (board[c] !== 0) {
        blocked = true;
        break;
      }
    }
    if (!blocked) total += GAIN[own];
  }
  return total;
}

function candidates(board: Stone[], stone: Stone, width: number) {
  const other = (3 - stone) as Stone;
  const near = new Set<number>();
  board.forEach((v, i) => {
    if (!v) return;
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    for (let ny = Math.max(0, y - 2); ny <= Math.min(SIZE - 1, y + 2); ny++)
      for (let nx = Math.max(0, x - 2); nx <= Math.min(SIZE - 1, x + 2); nx++)
        if (!board[ny * SIZE + nx]) near.add(ny * SIZE + nx);
  });
  return [...near]
    .map((cell) => {
      const attack = gain(board, cell, stone);
      return { cell, attack, value: attack + gain(board, cell, other) * 0.9 };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, width);
}

/** Looks a few plies ahead over the most promising cells. */
function search(board: Stone[], stone: Stone, depth: number, alpha: number, beta: number): number {
  const moves = candidates(board, stone, 7);
  if (!moves.length) return 0;
  if (moves.some((m) => m.attack >= GAIN[4])) return GAIN[4] * (depth + 1);
  if (depth === 0) return moves[0].attack - (moves[0].value - moves[0].attack) * 0.5;
  let best = -Infinity;
  for (const move of moves) {
    board[move.cell] = stone;
    const value = move.attack * 0.1 - search(board, (3 - stone) as Stone, depth - 1, -beta, -alpha);
    board[move.cell] = 0;
    best = Math.max(best, value);
    alpha = Math.max(alpha, value);
    if (alpha >= beta) break;
  }
  return best;
}

export function chooseMove(position: Stone[], stone: Stone, level: Level, random: Random): number {
  const board = [...position];
  const moves = candidates(board, stone, level === 'hard' ? 10 : 6);
  if (!moves.length) return Math.floor((SIZE * SIZE) / 2);
  // Take a win, or block one, before anything else.
  const urgent = moves.find((m) => m.attack >= GAIN[4]) ?? moves.find((m) => m.value >= GAIN[4] * 0.9);
  if (urgent) return urgent.cell;
  if (level === 'easy') {
    const close = moves.filter((m) => m.value >= moves[0].value * 0.45);
    return close[Math.floor(random() * close.length)].cell;
  }
  let best = moves[0].cell;
  let top = -Infinity;
  for (const move of moves) {
    board[move.cell] = stone;
    const value = move.value * 0.1 - search(board, (3 - stone) as Stone, 3, -Infinity, Infinity);
    board[move.cell] = 0;
    if (value > top) {
      top = value;
      best = move.cell;
    }
  }
  return best;
}
