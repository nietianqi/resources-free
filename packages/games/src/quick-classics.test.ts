import { seeded } from '@gp/game-sdk';
import { describe, expect, it } from 'vitest';
import * as flood from './color-flood/logic.ts';
import * as dab from './dots-and-boxes/logic.ts';
import { extend, pace } from './echo-lights/logic.ts';
import * as maze from './lantern-maze/logic.ts';
import * as mancala from './mancala/logic.ts';
import * as moles from './mole-garden/logic.ts';
import * as pegs from './peg-solitaire/logic.ts';
import * as pipes from './pipe-garden/logic.ts';

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

describe('mancala', () => {
  it('sows, skips the other store, gives an extra turn and captures', () => {
    expect(mancala.sow(mancala.create(), 2)).toMatchObject({ again: true, board: [4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0] });
    const long = mancala.sow([0, 0, 0, 0, 0, 9, 0, 1, 1, 1, 1, 1, 1, 0], 5);
    expect([long.board[13], long.path.length]).toEqual([0, 9]);
    const take = mancala.sow([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 5, 0, 0], 0);
    expect([take.captured, take.board[6], take.board[1], take.board[11]]).toEqual([6, 6, 0, 0]);
  });
  it('never loses a seed, and a higher level wins more', () => {
    const random = seeded(5);
    let points = 0;
    for (let game = 0; game < 24; game++) {
      let board = mancala.create();
      let side = (game % 2) as mancala.Side;
      while (!mancala.isOver(board)) {
        const next = mancala.sow(board, mancala.choosePit(board, side, side ? 'easy' : 'hard', random));
        board = next.board;
        expect(sum(board)).toBe(48);
        if (!next.again) side = (1 - side) as mancala.Side;
      }
      board = mancala.collect(board);
      points += Math.sign(board[6] - board[13]);
    }
    expect(points).toBeGreaterThan(14);
  }, 60_000);
});

describe('dots and boxes', () => {
  it('gives the box and another turn to whoever closes it', () => {
    const s = dab.create();
    const [top, bottom, left, right] = dab.sides(0);
    dab.draw(s, top); dab.draw(s, bottom); dab.draw(s, left);
    expect(s.turn).toBe(2);
    expect(dab.gives({ ...s, edges: [...s.edges], boxes: [...s.boxes] }, right)).toBe(0);
    expect(dab.draw(s, right)).toEqual([0]);
    expect([s.boxes[0], s.turn]).toEqual([2, 2]);
    expect(dab.draw(s, right)).toEqual([]);
  });
  it('ends with every box owned, and a higher level wins more', () => {
    const random = seeded(9);
    for (const [strong, weak] of [['medium', 'easy'], ['hard', 'medium']] as const) {
      let wins = 0;
      for (let game = 0; game < 40; game++) {
        const s = dab.create(game % 2 ? 1 : 2);
        while (!dab.isOver(s)) dab.draw(s, dab.chooseEdge(s, s.turn === 1 ? strong : weak, random));
        expect(dab.owned(s, 1) + dab.owned(s, 2)).toBe(25);
        if (dab.owned(s, 1) > dab.owned(s, 2)) wins++;
      }
      expect(wins, strong).toBeGreaterThan(24);
    }
  });
});

describe('peg solitaire', () => {
  it('can be solved down to one peg on every board', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      let board = pegs.create(level);
      const path = pegs.solve(board, 5_000_000);
      expect(path, level).not.toBeNull();
      for (const [from, to] of path!) {
        expect(pegs.targets(board, from)).toContain(to);
        board = pegs.jump(board, from, to);
      }
      expect(pegs.pegs(board)).toBe(1);
      expect(pegs.isStuck(board)).toBe(true);
    }
    expect(pegs.pegs(pegs.create('hard'))).toBe(32);
  }, 60_000);
});

describe('pipe garden', () => {
  it('starts mostly dry and can always be finished by turning', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) for (let seed = 1; seed <= 20; seed++) {
      const size = pipes.SIZES[level];
      const tiles = pipes.layout(size, seeded(seed));
      const source = Math.floor(size / 2) * size + Math.floor(size / 2);
      expect(pipes.isDone({ size, tiles, source })).toBe(true);
      expect(sum(tiles.map((tile) => [1, 2, 4, 8].filter((bit) => tile & bit).length))).toBe((size * size - 1) * 2);
      const puzzle = pipes.makePuzzle(level, seeded(seed));
      expect(pipes.isDone(puzzle)).toBe(false);
      puzzle.tiles.forEach((tile, i) => expect([0, 1, 2, 3].map((n) => { let t = tile; for (let k = 0; k < n; k++) t = pipes.turn(t); return t; })).toContain(tiles[i]));
    }
  });
});

it('echo lights: one more light each round, never three alike, faster until a limit', () => {
  let order: number[] = [];
  for (let i = 0; i < 300; i++) {
    const next = extend(order, 4, seeded(i));
    expect(next.slice(0, -1)).toEqual(order);
    order = next;
  }
  order.forEach((pad, i) => expect(i > 1 && pad === order[i - 1] && pad === order[i - 2]).toBe(false));
  expect([pace(1), pace(16), pace(99)]).toEqual([620, 260, 260]);
});

describe('mole garden', () => {
  it('scores hits, rewards a row and punishes hedgehogs', () => {
    const s = moles.create();
    const hit = (kind: moles.Kind) => {
      s.guests = [{ kind, hole: 3, left: 1, hit: false }];
      return moles.tap(s, 3);
    };
    for (let i = 0; i < 4; i++) expect(hit('mole')!.points).toBe(10);
    expect(moles.tap(s, 3)).toBeNull();
    expect(s.row).toBe(0);
    for (let i = 0; i < 4; i++) hit('mole');
    expect(hit('gold')!.points).toBe(40);
    expect([s.score, hit('hedgehog')!.points, s.score, s.row]).toEqual([120, -20, 100, 0]);
  });
  it('ends after 45 seconds and never puts two guests into one hole', () => {
    const s = moles.create();
    const random = seeded(3);
    let seconds = 0;
    let seen = 0;
    for (;;) {
      const before = s.guests.length;
      const end = moles.step(s, 0.05, random);
      if (s.guests.length > before) seen++;
      expect(new Set(s.guests.map((g) => g.hole)).size).toBe(s.guests.length);
      seconds += 0.05;
      if (end) break;
    }
    expect(seconds).toBeCloseTo(moles.LENGTH, 0);
    expect(seen).toBeGreaterThan(40);
  });
});

describe('color flood', () => {
  it('can be finished within the moves on every level', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) for (let seed = 1; seed <= 6; seed++) {
      const { size, colors } = flood.LEVELS[level];
      const game = flood.makeGame(level, seeded(seed));
      const steps = flood.solve(game.grid, size, colors);
      expect(steps.length).toBeLessThanOrEqual(game.limit);
      expect(flood.isDone(steps.reduce((grid, color) => flood.flood(grid, size, color), game.grid))).toBe(true);
    }
  }, 30_000);
});

describe('lantern maze', () => {
  it('builds mazes without dead ends where every light can be reached', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const open = maze.makeMaze(seeded(seed));
      const all = open.flatMap((free, cell) => (free ? [cell] : []));
      const found = new Set([maze.START]);
      for (const cell of found) for (const way of maze.ways(open, cell)) found.add(cell + maze.STEPS[way]);
      expect(open[maze.START] && open[maze.HOME]).toBe(true);
      expect(found.size, `seed ${seed}`).toBe(all.length);
      for (const cell of all) expect(maze.ways(open, cell).length, `seed ${seed}`).toBeGreaterThan(1);
    }
  });
  /** Walks to the nearest light it can reach before any moth. */
  function play(seed: number, seconds: number) {
    const random = seeded(seed);
    const s = maze.create(random);
    const distances = (from: number[]) => {
      const steps = new Map(from.map((cell) => [cell, 0]));
      for (const [cell, n] of steps) for (const way of maze.ways(s.open, cell)) if (!steps.has(cell + maze.STEPS[way])) steps.set(cell + maze.STEPS[way], n + 1);
      return steps;
    };
    let over = false;
    let decided = -1;
    for (let t = 0; t < seconds && !over; t += 1 / 60) {
      // One decision for each crossing, made on the way to it.
      const base = s.player.way < 0 ? s.player.cell : s.player.cell + maze.STEPS[s.player.way];
      if (base === decided && s.player.way >= 0) {
        over = maze.step(s, 1 / 60, random).includes('over');
        continue;
      }
      decided = base;
      const goals = new Set([...s.lights, ...s.lanterns]);
      const moth = distances(s.moths.filter((m) => !m.scared && m.rest <= 0).map((m) => m.cell));
      const safe = (cell: number, n: number) => (moth.get(cell) ?? 99) > n + 1;
      const queue = maze.ways(s.open, base).map((way) => ({ cell: base + maze.STEPS[way], way, n: 1 })).filter(({ cell }) => safe(cell, 1));
      const seen = new Set(queue.map(({ cell }) => cell));
      let far = { gap: -1, way: s.want };
      let found = false;
      for (const { cell, way, n } of queue) {
        if (goals.has(cell)) {
          s.want = way;
          found = true;
          break;
        }
        const gap = (moth.get(cell) ?? 99) - n;
        if (gap > far.gap) far = { gap, way };
        for (const next of maze.ways(s.open, cell)) {
          const to = cell + maze.STEPS[next];
          if (seen.has(to) || !safe(to, n + 1)) continue;
          seen.add(to);
          queue.push({ cell: to, way, n: n + 1 });
        }
      }
      if (!found) s.want = far.way;
      over = maze.step(s, 1 / 60, random).includes('over');
      for (const walker of [s.player, ...s.moths]) if (!s.open[walker.cell]) throw new Error('walked into a hedge');
    }
    return s;
  }
  it('is over when nobody steers, and a careful player clears levels', () => {
    const runs = [1, 2, 3, 4].map((seed) => play(seed, 240));
    expect(Math.max(...runs.map((s) => s.level))).toBeGreaterThan(1);
    const random = seeded(1);
    const idle = maze.create(random);
    let seconds = 0;
    while (seconds < 200 && !maze.step(idle, 1 / 60, random).includes('over')) seconds += 1 / 60;
    expect(idle.lives).toBe(0);
  }, 60_000);
});
