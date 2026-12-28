import { seeded } from '@gp/game-sdk';
import { describe, expect, it } from 'vitest';
import * as blocks from './block-fit/logic.ts';
import { ballSpeed, LEVELS as WALLS } from './brick-breaker/logic.ts';
import { coloursAt as bubbleColours } from './bubble-pop/logic.ts';
import { speedAt as runnerSpeed } from './canyon-runner/logic.ts';
import { allGames } from './catalog.ts';
import { coloursAt, isSolved as isPoured, makeLevel, pour } from './color-pour/logic.ts';
import * as cafe from './corner-cafe/logic.ts';
import { LEVELS as YARDS } from './crate-keeper/levels.ts';
import { parse, solve as solveYard } from './crate-keeper/logic.ts';
import * as defense from './crystal-defense/logic.ts';
import { isSolved as isOrdered, press, type Puzzle } from './fifteen-puzzle/logic.ts';
import { SIZE, winningLine, type Stone } from './gomoku/logic.ts';
import { LINES } from './four-in-a-row/logic.ts';
import { goalFor, points } from './gem-match/logic.ts';
import { topSpeed } from './highway-dash/logic.ts';
import { SYMBOLS } from './memory-match/logic.ts';
import { deduce, SIZES, type Mark } from './picture-logic/logic.ts';
import { speedAt as floorSpeed } from './sky-stack/logic.ts';
import { generate, PEERS, solve, type Grid } from './sudoku/logic.ts';
import { kindsAt, makeLevel as makePile } from './triple-tiles/logic.ts';

/** The diagrams teach players how to reason, so the rules of the games check them. */
const boards = (slug: string) => allGames.find((g) => g.slug === slug)!.i18n.en.guide!.steps.map((s) => s.board);

describe('guides', () => {
  it('sudoku: the green digit is right and the crossed cells are out', () => {
    for (const board of boards('sudoku')) {
      const cells = [...board.join('')];
      const grid: Grid = cells.map((c) => (/\d/.test(c) ? Number(c) : 0));
      const solution: Grid = [];
      expect(solve(grid, 2, solution)).toBe(1);
      const at = cells.findIndex((c) => /[a-i]/.test(c));
      const digit = cells[at].charCodeAt(0) - 96;
      expect(solution[at]).toBe(digit);
      const fits = (i: number) => !grid[i] && !PEERS[i].some((p) => grid[p] === digit);
      const asked = cells.flatMap((c, i) => (c === '?' ? [i] : []));
      cells.forEach((c, i) => {
        if (c === '?') expect(fits(i)).toBe(true);
        if (c === 'x') expect(fits(i) && !asked.some((q) => PEERS[q].includes(i))).toBe(false);
      });
      // Nothing else in the row, column or box may be left open for that digit, or only one digit fits the cell.
      const box = (i: number) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
      const others = cells.flatMap((c, i) => (i !== at && box(i) === box(at) && c !== 'x' && fits(i) ? [i] : []));
      const options = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !PEERS[at].some((p) => grid[p] === d));
      expect(options.length === 1 || others.length === 0).toBe(true);
    }
  });
  it('picture logic: exactly the green cells follow from the clue', () => {
    for (const [row] of boards('picture-logic')) {
      const [clue, cells] = row.split(':');
      const known = [...cells].map((c) => ({ '#': 1, x: 2 })[c] ?? 0) as Mark[];
      const after = [...cells].map((c) => ({ '#': 1, x: 2, '+': 1, '-': 2 })[c] ?? 0);
      expect(deduce(clue.split(' ').map(Number), known)).toEqual(after);
    }
  });
  it('color pour: the diagrams follow level 1 to the end in eight pours', () => {
    const tubes = makeLevel(1);
    const show = () => tubes.map((t) => t.map((c) => 'ABC'[c]).join('').padEnd(4, '.'));
    const [start, middle, late] = boards('color-pour');
    const go = (...moves: [number, number][]) => moves.forEach(([a, b]) => expect(pour(tubes[a], tubes[b])).toBeGreaterThan(0));
    expect(show()).toEqual(start);
    go([2, 3], [0, 2], [1, 3]);
    expect(show()).toEqual(middle);
    go([0, 4], [0, 2]);
    expect(show()).toEqual(late);
    go([1, 4], [1, 3], [1, 4]);
    expect(isPoured(tubes)).toBe(true);
  });
  it('gomoku: the marked points do what the text says', () => {
    const place = (rows: string[]) => {
      const board: Stone[] = Array(SIZE * SIZE).fill(0);
      const points: number[] = [];
      rows.forEach((row, y) => [...row].forEach((c, x) => {
        const cell = (y + 4) * SIZE + x + 3;
        if (c === 'X') board[cell] = 1;
        if (c === 'O') board[cell] = 2;
        if (c === '*') points.push(cell);
      }));
      expect(board.filter((s) => s === 1).length).toBe(board.filter((s) => s === 2).length); // black to move
      return { board, points };
    };
    const wins = (board: Stone[], stone: Stone) => board.flatMap((s, i) => {
      if (s) return [];
      const next = [...board];
      next[i] = stone;
      return winningLine(next, i) ? [i] : [];
    });
    /** Moves that leave two ways to win, which cannot both be blocked. */
    const openFours = (board: Stone[], stone: Stone) => board.flatMap((s, i) => {
      if (s) return [];
      const next = [...board];
      next[i] = stone;
      return wins(next, stone).length > 1 ? [i] : [];
    });
    const [three, hole, fork] = boards('gomoku').map(place);
    expect(openFours(three.board, 2)).toEqual(expect.arrayContaining(three.points));
    for (const point of three.points) {
      const blocked = [...three.board];
      blocked[point] = 1;
      expect(openFours(blocked, 2).length).toBeLessThan(openFours(three.board, 2).length);
    }
    expect(wins(hole.board, 2)).toEqual(hole.points);
    expect(openFours(fork.board, 1)).toEqual([]);
    fork.board[fork.points[0]] = 1;
    for (const reply of openFours(fork.board, 1)) {
      const answered = [...fork.board];
      answered[reply] = 2;
      expect(openFours(answered, 1).length).toBeGreaterThan(0);
    }
  });
  it('fifteen puzzle: the described slides finish the row, the column and the corner', () => {
    const read = (rows: string[]): Puzzle => ({ size: 4, tiles: rows.flatMap((r) => r.split(' ').map((c) => (c === '_' ? 0 : parseInt(c)))) });
    const slide = (p: Puzzle, ...tiles: number[]) => tiles.forEach((n) => expect(press(p, p.tiles.indexOf(n))).toBe(1));
    /** Boards that cannot be reached by sliding would teach nonsense. */
    const solvable = ({ tiles }: Puzzle) => {
      const order = tiles.filter(Boolean);
      const inversions = order.flatMap((a, i) => order.slice(i + 1).filter((b) => b < a)).length;
      return (inversions + 4 - Math.floor(tiles.indexOf(0) / 4)) % 2 === 1;
    };
    const [row, column, corner] = boards('fifteen-puzzle').map(read);
    for (const p of [row, column, corner]) expect(solvable(p)).toBe(true);
    slide(row, 3, 4);
    expect(row.tiles.slice(0, 4)).toEqual([1, 2, 3, 4]);
    slide(column, 9, 13);
    expect([0, 4, 8, 12].map((i) => column.tiles[i])).toEqual([1, 5, 9, 13]);
    slide(corner, 15, 11, 12);
    expect(isOrdered(corner)).toBe(true);
  });
});

it('states the numbers that the games really use', () => {
  for (const [level, digits] of [['easy', 42], ['medium', 34], ['hard', 28]] as const)
    for (const seed of [1, 2, 3]) expect(generate(level, seeded(seed)).givens.filter(Boolean)).toHaveLength(digits);
  expect([1, 2, 3, 7, 8, 13, 27, 28, 90].map(coloursAt)).toEqual([3, 4, 5, 5, 6, 7, 9, 10, 10]);
  expect(Object.values(SIZES)).toEqual([5, 10, 15]);
});

it('states the numbers of the other games as well', () => {
  expect(blocks.PIECES).toHaveLength(27);
  expect([ballSpeed(8) < ballSpeed(9), ballSpeed(9) === ballSpeed(20), WALLS.length]).toEqual([true, true, 5]);
  expect([0, 39, 40, 80, 500].map(bubbleColours)).toEqual([4, 4, 5, 6, 6]);
  expect([runnerSpeed(1000) / runnerSpeed(0), runnerSpeed(5000)]).toEqual([2, runnerSpeed(1000)]);
  expect([cafe.START_CASH, cafe.RENT, cafe.FLYER_COST, cafe.UPGRADES]).toEqual([80, 15, 12, { machine: 90, terrace: 140, cake: 180 }]);
  const pushes = YARDS.map((rows) => { const { level, position } = parse(rows); return solveYard(level, position)!; });
  expect([pushes.length, Math.min(...pushes), Math.max(...pushes)]).toEqual([24, 4, 19]);
  expect(Object.values(defense.TOWERS).map((t) => t.cost)).toEqual([50, 90, 70]);
  const kinds = Array.from({ length: 20 }, (_, i) => new Set(defense.waveOf(i + 1).map((f) => f.kind)));
  expect(kinds.flatMap((k, i) => (k.has('scout') ? [i + 1] : []))).toEqual([2, 5, 8, 11, 14, 17, 20]);
  expect(kinds.flatMap((k, i) => (k.has('brute') ? [i + 1] : []))).toEqual([5, 7, 9, 11, 13, 15, 17, 19]);
  expect(LINES).toHaveLength(69);
  expect([[3], [4], [5], [6]].map(([n]) => points([Array(n).fill(0)], 1))).toEqual([30, 60, 100, 100]);
  expect([goalFor(1), goalFor(2)]).toEqual([900, 1150]);
  expect([topSpeed(2900) < topSpeed(3000), topSpeed(3000) === topSpeed(9000)]).toEqual([true, true]);
  expect(SYMBOLS).toBe(15);
  expect([floorSpeed(55) < floorSpeed(56), floorSpeed(56) === floorSpeed(99)]).toEqual([true, true]);
  expect([1, 2, 3, 10, 11, 20].map((n) => makePile(n).tiles.length)).toEqual([21, 30, 39, 102, 108, 108]);
  expect([1, 7, 8, 30].map(kindsAt)).toEqual([5, 11, 12, 12]);
});

it('explains every game with facts and answers in every language', () => {
  for (const { slug, status, i18n } of allGames.filter((g) => g.status === 'published'))
    for (const [lang, text] of Object.entries(i18n)) expect([text.facts?.length ?? 0, text.stuck?.length ?? 0].every((n) => n >= 2), `${slug}/${lang} ${status}`).toBe(true);
});

it('gives the first ten ranks a reason in every language', () => {
  for (const game of allGames.filter((g) => g.status === 'published' && g.rank <= 10))
    for (const [lang, text] of Object.entries(game.i18n)) expect(text.pick, `${game.slug}/${lang}`).toBeTruthy();
});

it('keeps other people\'s trademarks out of names and texts', () => {
  for (const { slug, i18n } of allGames) expect(JSON.stringify(i18n), slug).not.toMatch(/picross|ピクロス|sokoban|倉庫番|tetris|connect four|candy crush|whack|pac-?man|吃豆|ドットイート|comer puntos|come pontos|flood it|フラッドイット|brainvita|othello|オセロ|mastermind|battleship/i);
});
