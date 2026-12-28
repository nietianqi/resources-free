import { describe, expect, it } from 'vitest';
import { seeded } from '@gp/game-sdk';
import * as bricks from './brick-breaker/logic.ts';
import * as fifteen from './fifteen-puzzle/logic.ts';
import * as gems from './gem-match/logic.ts';
import * as gomoku from './gomoku/logic.ts';
import * as memory from './memory-match/logic.ts';
import manifest from './minesweeper/game.json';
import * as mines from './minesweeper/logic.ts';
import * as merge from './number-merge-2048/logic.ts';
import * as runner from './canyon-runner/logic.ts';
import * as snake from './snake/logic.ts';
import * as sudoku from './sudoku/logic.ts';

const zero = () => 0;

describe('snake', () => {
  it('grows by eating and dies at the wall', () => {
    const s = snake.create(9, zero);
    s.food = { x: s.body[0].x + 1, y: s.body[0].y };
    expect(snake.tick(s, zero)).toBe('eat');
    expect(s.body).toHaveLength(4);
    let last = '';
    for (let i = 0; i < 9 && last !== 'dead'; i++) last = snake.tick(s, zero);
    expect(last).toBe('dead');
  });
  it('ignores reversals and keeps two quick turns', () => {
    const s = snake.create(9, zero);
    snake.turn(s, 'left');
    expect(s.queue).toEqual([]);
    snake.turn(s, 'up');
    snake.turn(s, 'left');
    snake.turn(s, 'down');
    expect(s.queue).toEqual(['up', 'left']);
  });
  it('may follow its own tail', () => {
    const s = snake.create(9, zero);
    s.body = [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 1, y: 2 }];
    s.direction = 'left';
    s.queue = ['down'];
    s.food = { x: 8, y: 8 };
    expect(snake.tick(s, zero)).toBe('move');
  });
});

describe('2048', () => {
  const board = (values: number[]): merge.Board => ({
    tiles: values.flatMap((value, i) => (value ? [{ id: i + 1, value, row: Math.floor(i / 4), col: i % 4 }] : [])),
    score: 0, nextId: 99, won: false,
  });
  const row = (b: merge.Board, r = 0) => [0, 1, 2, 3].map((c) => b.tiles.find((t) => t.row === r && t.col === c)?.value ?? 0);
  it('merges each tile once per move', () => {
    const left = merge.slide(board([2, 2, 2, 2]), 'left')!;
    expect(row(left.board)).toEqual([4, 4, 0, 0]);
    expect(left.board.score).toBe(8);
    expect(left.gone).toHaveLength(2);
    expect(row(merge.slide(board([4, 2, 2, 0]), 'left')!.board)).toEqual([4, 4, 0, 0]);
    expect(row(merge.slide(board([2, 2, 2, 0]), 'right')!.board)).toEqual([0, 0, 2, 4]);
  });
  it('moves columns', () => {
    const down = merge.slide(board([2, 0, 0, 0, 2]), 'down')!.board;
    expect(row(down, 3)).toEqual([4, 0, 0, 0]);
  });
  it('knows when nothing can move', () => {
    expect(merge.slide(board([2, 4, 2, 4]), 'left')).toBeNull();
    expect(merge.isStuck(board([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]))).toBe(true);
    expect(merge.isStuck(board([2, 2, 4, 8, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]))).toBe(false);
  });
});

describe('sudoku', () => {
  it.each(['easy', 'medium', 'hard'] as const)('makes a uniquely solvable %s puzzle', (level) => {
    const { givens, solution } = sudoku.generate(level, seeded(7));
    expect(sudoku.solve(givens)).toBe(1);
    expect(sudoku.conflicts(solution).size).toBe(0);
    expect(solution.every((v) => v >= 1 && v <= 9)).toBe(true);
    expect(givens.every((v, i) => v === 0 || v === solution[i])).toBe(true);
    expect(givens.filter(Boolean).length).toBeLessThanOrEqual(sudoku.GIVENS[level] + 3);
  });
  it('gives everyone the same daily puzzle, and never changes a published one', () => {
    expect(sudoku.dailyPuzzle('2026-12-28').givens.join('')).toBe('008000041000830000460290000294005017780100032310700400009416500502000000000500084');
    const seen = new Set<string>();
    for (let day = 0; day < 60; day++) {
      const { givens, solution } = sudoku.dailyPuzzle(new Date(Date.UTC(2026, 11, 28 + day)).toISOString().slice(0, 10));
      expect(sudoku.solve(givens)).toBe(1);
      expect(givens.every((v, i) => !v || v === solution[i])).toBe(true);
      seen.add(givens.join(''));
    }
    expect(seen.size).toBe(60);
  });
  it('marks both cells of a conflict', () => {
    const grid = Array(81).fill(0);
    grid[0] = grid[8] = 5;
    expect([...sudoku.conflicts(grid)]).toEqual([0, 8]);
  });
});

describe('minesweeper', () => {
  it('never puts a mine on or beside the first dig', () => {
    for (let seed = 0; seed < 50; seed++) {
      const f = mines.create(9, 9, 10);
      mines.dig(f, 40, seeded(seed));
      expect(f.mine.filter(Boolean)).toHaveLength(10);
      expect(f.near[40]).toBe(0);
      expect(f.state).not.toBe('lost');
    }
  });
  it('is won by opening every safe cell and lost on a mine', () => {
    const f = mines.create(9, 9, 10);
    mines.dig(f, 0, seeded(3));
    f.mine.forEach((m, i) => m || mines.dig(f, i, zero));
    expect(f.state).toBe('won');
    const g = mines.create(9, 9, 10);
    mines.dig(g, 0, seeded(3));
    mines.dig(g, g.mine.indexOf(true), zero);
    expect(g.state).toBe('lost');
  });
  it('explains only deductions that hold', () => {
    const boards = manifest.i18n.en.guide.steps.slice(1).map((step) => step.board);
    for (const [top, clues] of boards) {
      const layouts = Array.from({ length: 2 ** top.length }, (_, bits) => [...top].map((_c, i) => (bits >> i) & 1)).filter((mine) =>
        [...clues].every((clue, i) => {
          const near = (mine[i - 1] ?? 0) + mine[i] + (mine[i + 1] ?? 0);
          return i === clues.length - 1 ? near <= Number(clue) : near === Number(clue); // the last clue may touch cells outside the picture
        }));
      expect(layouts.length).toBeGreaterThan(0);
      for (const mine of layouts) [...top].forEach((cell, i) => cell !== '?' && expect(mine[i], top).toBe(cell === 'F' ? 1 : 0));
    }
  });
  it('protects flagged cells', () => {
    const f = mines.create(9, 9, 10);
    mines.toggleFlag(f, 5);
    mines.dig(f, 5, zero);
    expect(f.open[5]).toBe(false);
  });
});

describe('gomoku', () => {
  const at = (x: number, y: number) => y * gomoku.SIZE + x;
  const place = (one: number[], two: number[]) => {
    const b: gomoku.Stone[] = Array(225).fill(0);
    one.forEach((c) => (b[c] = 1));
    two.forEach((c) => (b[c] = 2));
    return b;
  };
  it.each(['easy', 'hard'] as const)('%s takes a win and blocks a four', (level) => {
    const four = [3, 4, 5, 6].map((x) => at(x, 7));
    expect([at(2, 7), at(7, 7)]).toContain(gomoku.chooseMove(place([at(0, 0), at(1, 1), at(2, 2), at(3, 3)], four), 2, level, zero));
    expect(gomoku.chooseMove(place(four, [at(2, 7), at(9, 9), at(9, 10)]), 2, level, zero)).toBe(at(7, 7));
  });
  it('hard answers an open three', () => {
    const three = [5, 6, 7].map((x) => at(x, 7));
    const reply = gomoku.chooseMove(place(three, [at(5, 5), at(9, 9)]), 2, 'hard', zero);
    expect([at(3, 7), at(4, 7), at(8, 7), at(9, 7)]).toContain(reply);
  });
  it('finds diagonal wins', () => {
    const line = [0, 1, 2, 3, 4].map((i) => at(10 - i, 2 + i));
    expect(gomoku.winningLine(place(line, []), line[2])).toHaveLength(5);
  });
  it('hard beats easy most of the time', () => {
    let wins = 0;
    for (let game = 0; game < 4; game++) {
      const random = seeded(game + 1);
      const b: gomoku.Stone[] = Array(225).fill(0);
      let stone: gomoku.Stone = game % 2 ? 1 : 2;
      for (let turn = 0; turn < 225; turn++) {
        const move = gomoku.chooseMove(b, stone, stone === 1 ? 'hard' : 'easy', random);
        expect(b[move]).toBe(0);
        b[move] = stone;
        if (gomoku.winningLine(b, move)) {
          if (stone === 1) wins++;
          break;
        }
        stone = (3 - stone) as gomoku.Stone;
      }
    }
    expect(wins).toBeGreaterThanOrEqual(3);
  }, 60_000);
});

describe('gem match', () => {
  it('starts without runs but with a move', () => {
    for (let seed = 0; seed < 30; seed++) {
      const grid = gems.create(seeded(seed));
      expect(gems.runs(grid)).toEqual([]);
      expect(gems.findMove(grid)).not.toBeNull();
    }
  });
  it('refills without losing the remaining gems', () => {
    const grid = gems.create(seeded(1));
    const kept = grid.filter((_, i) => i >= 8).map((g) => g!.id);
    const next = gems.refill(grid.map((g, i) => (i < 8 ? null : g)), seeded(2));
    expect(next.every(Boolean)).toBe(true);
    expect(next.map((g) => g!.id)).toEqual(expect.arrayContaining(kept));
  });
  it('does not match across the edge of a row', () => {
    const grid: gems.Grid = Array.from({ length: 64 }, (_, i) => ({ id: i, kind: 10 + i }));
    for (const i of [6, 7, 8]) grid[i]!.kind = 1;
    expect(gems.runs(grid)).toEqual([]);
    for (const i of [5]) grid[i]!.kind = 1;
    expect(gems.runs(grid)).toEqual([[5, 6, 7]]);
  });
  it('rewards long runs and chains', () => {
    expect(gems.points([[1, 2, 3]], 1)).toBe(30);
    expect(gems.points([[1, 2, 3, 4, 5]], 2)).toBe(200);
  });
});

it('memory deals pairs and matches them', () => {
  const cards = memory.deal(6, seeded(4));
  expect(cards).toHaveLength(12);
  const mate = cards.findIndex((c, i) => i > 0 && c.symbol === cards[0].symbol);
  expect(memory.flip(cards, 0)).toBeNull();
  expect(memory.flip(cards, 0)).toBeNull();
  expect(memory.flip(cards, mate)).toEqual({ pair: [0, mate], match: true });
  expect(cards[0].matched).toBe(true);
});

describe('fifteen', () => {
  it.each([3, 4, 5])('deals a solvable %i board', (size) => {
    const { tiles } = fifteen.create(size, seeded(size));
    expect([...tiles].sort((a, b) => a - b)).toEqual([...Array(size * size).keys()]);
    const list = tiles.filter(Boolean);
    const inversions = list.reduce((n, v, i) => n + list.slice(i + 1).filter((w) => w < v).length, 0);
    const gapFromBottom = size - 1 - Math.floor(tiles.indexOf(0) / size);
    expect((size % 2 ? inversions : inversions + gapFromBottom) % 2).toBe(0);
  });
  it('slides several tiles and stops at edges', () => {
    const p = { size: 3, tiles: [1, 2, 3, 4, 5, 6, 7, 8, 0] };
    expect(fifteen.push(p, 'left')).toBe(0);
    expect(fifteen.press(p, 6)).toBe(2);
    expect(p.tiles).toEqual([1, 2, 3, 4, 5, 6, 0, 7, 8]);
    expect(fifteen.press(p, 1)).toBe(0);
    expect(fifteen.push(p, 'right')).toBe(0);
    expect(fifteen.push(p, 'left')).toBe(1);
  });
});

it('runner difficulty stays within playable limits', () => {
  expect(runner.pickObstacle(0, zero)).toBe('rock');
  expect(runner.pickObstacle(500, zero)).toBe('bird');
  expect(runner.speedAt(1e6)).toBe(640);
  expect(runner.gapAt(1e6, zero)).toBeGreaterThan((2 * 830) / 2300);
});

it('brick levels are well formed and the ball keeps its speed', () => {
  for (const rows of bricks.LEVELS) for (const r of rows) expect(r).toMatch(/^[a-f#.]{10}$/);
  const flat = bricks.steady(400, 1, 400);
  expect(Math.hypot(flat.x, flat.y)).toBeCloseTo(400);
  expect(Math.abs(flat.y)).toBeGreaterThan(80);
  expect(bricks.bounce(0, 100)).toEqual({ x: 0, y: -100 });
});
