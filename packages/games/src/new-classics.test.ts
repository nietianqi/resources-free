import { seeded } from '@gp/game-sdk';
import { describe, expect, it } from 'vitest';
import * as chess from './chess/logic.ts';
import * as ttt from './tic-tac-toe/logic.ts';
import * as code from './code-breaker/logic.ts';
import * as sea from './sea-battle/logic.ts';
import * as words from './word-search/logic.ts';
import * as cell from './freecell/logic.ts';
import * as golf from './mini-golf/logic.ts';
import * as hockey from './air-hockey/logic.ts';

const place = (rows: string, white = true, castling = ''): chess.Position => ({
  board: rows.split('/').flatMap((row) => [...row].flatMap((c) => (/\d/.test(c) ? Array<string>(Number(c)).fill('') : [c]))), white, castling, passing: -1, quiet: 0,
});
const nodes = (p: chess.Position, depth: number): number => (depth ? chess.legalMoves(p).reduce((sum, m) => sum + nodes(chess.play(p, m), depth - 1), 0) : 1);

describe('chess', () => {
  it('finds exactly the known number of positions', () => {
    expect(nodes(chess.opening(), 3)).toBe(8902);
    // Known test positions with castling, en passant, pins and promotions.
    expect(nodes(place('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R', true, 'KQkq'), 3)).toBe(97862);
    expect(nodes(place('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8'), 4)).toBe(43238);
    expect(nodes(place('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1', true, 'kq'), 3)).toBe(9467);
  });
  it('sees mate, stalemate and draws', () => {
    expect(chess.ending(place('R5k1/5ppp/8/8/8/8/8/6K1', false), [])).toBe('mate');
    expect(chess.ending(place('k7/2Q5/1K6/8/8/8/8/8', false), [])).toBe('stalemate');
    expect(chess.ending(place('k7/8/1K6/8/8/8/8/5B2'), [])).toBe('few');
    const p = chess.opening();
    expect(chess.ending(p, Array(3).fill(chess.keyOf(p)))).toBe('repeat');
    expect(chess.ending({ ...p, quiet: 100 }, [])).toBe('quiet');
  });
  it('mates in one, takes a free queen and stays within the rules', () => {
    for (const level of ['medium', 'hard'] as const) {
      const mate = chess.chooseMove(place('6k1/5ppp/8/8/8/8/8/R5K1'), level, seeded(1));
      expect(chess.squareName(mate.to)).toBe('a8');
      expect(chess.chooseMove(place('3qk3/8/8/8/8/8/3R4/3RK3'), level, seeded(2)).taken).toBe('q');
    }
    const random = seeded(5);
    let p = chess.opening();
    const history = [chess.keyOf(p)];
    for (let i = 0; i < 60 && !chess.ending(p, history); i++) {
      const move = chess.chooseMove(p, p.white ? 'medium' : 'easy', random, history);
      expect(chess.legalMoves(p)).toContainEqual(move);
      p = chess.play(p, move);
      history.push(chess.keyOf(p));
    }
  });
});

describe('tic-tac-toe', () => {
  const game = (level: ttt.Level, seed: number) => {
    const random = seeded(seed);
    const board = Array<ttt.Mark>(9).fill(0);
    for (let turn = seed % 2; ttt.free(board).length && !ttt.winner(board); turn++) board[turn % 2 ? ttt.chooseCell(board, 2, level, random) : ttt.free(board)[Math.floor(random() * ttt.free(board).length)]] = turn % 2 ? 2 : 1;
    return ttt.winner(board)?.who ?? 0;
  };
  it('never loses on hard, and can be beaten below that', () => {
    const wins = (level: ttt.Level) => Array.from({ length: 80 }, (_, i) => game(level, i)).filter((who) => who === 1).length;
    expect(wins('hard')).toBe(0);
    expect(wins('medium')).toBeGreaterThan(0);
    expect(wins('easy')).toBeGreaterThan(wins('medium'));
  });
});

describe('code breaker', () => {
  it('counts every peg once', () => {
    expect(code.check([0, 1, 2, 3], [0, 1, 2, 3])).toEqual({ exact: 4, near: 0 });
    expect(code.check([0, 0, 1, 2], [0, 1, 0, 0])).toEqual({ exact: 1, near: 2 });
    expect(code.check([1, 1, 2, 2], [3, 3, 3, 3])).toEqual({ exact: 0, near: 0 });
  });
  it('has the number of codes the page names', () => {
    expect([code.fitting('easy', []), code.fitting('medium', []), code.fitting('hard', [])]).toEqual([360, 1296, 32768]);
    for (let i = 0; i < 50; i++) expect(new Set(code.makeCode('easy', seeded(i))).size).toBe(4);
  });
});

describe('sea battle', () => {
  it('places six ships that never touch', () => {
    for (let seed = 0; seed < 200; seed++) {
      const ships = sea.placeFleet(seeded(seed));
      expect(ships.map((s) => s.length)).toEqual(sea.FLEET);
      ships.forEach((ship, i) => ships.forEach((other, j) => {
        if (i < j) for (const a of ship) for (const b of other) expect(Math.max(Math.abs((a % 10) - (b % 10)), Math.abs(Math.floor(a / 10) - Math.floor(b / 10)))).toBeGreaterThan(1);
      }));
    }
  });
  it('needs fewer shots on every level', () => {
    const average = (level: sea.Level) => {
      let shots = 0;
      for (let seed = 0; seed < 60; seed++) {
        const random = seeded(seed);
        const water = sea.newSea(random);
        while (!sea.allSunk(water)) {
          const cell = sea.chooseShot(water, level, random);
          expect(water.shots.has(cell)).toBe(false);
          sea.fire(water, cell);
          shots++;
        }
      }
      return shots / 60;
    };
    const [easy, medium, hard] = [average('easy'), average('medium'), average('hard')];
    expect(easy).toBeGreaterThan(medium);
    expect(medium).toBeGreaterThan(hard);

  });
});

describe('word search', () => {
  it('hides every word exactly once', () => {
    const list = ['apple', 'banana', 'cherry', 'grape', 'lemon', 'mango', 'melon', 'orange', 'peach', 'pear', 'plum', 'kiwi'].map((w) => w.toUpperCase());
    for (const level of ['easy', 'medium', 'hard'] as const) for (let seed = 0; seed < 20; seed++) {
      const puzzle = words.makePuzzle(list, level, seeded(seed));
      expect(puzzle.words).toHaveLength(words.LEVELS[level].words);
      for (const { word, cells } of puzzle.words) {
        expect(cells.map((c) => puzzle.letters[c]).join('')).toBe(word);
        expect(words.places(puzzle.letters, puzzle.size, word)).toBe(1);
        expect(words.between(puzzle.size, cells[0], cells.at(-1)!)).toEqual(cells);
      }
    }
  });
});

describe('freecell', () => {
  it('moves only as many cards as the free places allow', () => {
    const table: cell.Table = { cells: [null, null, null, null], home: [0, 0, 0, 0], columns: [[], [], [], [], [], [], [], []] };
    expect(cell.capacity(table, 0)).toBe(5 * 128);
    table.columns = table.columns.map((_, i) => [i]);
    table.cells = [20, 21, 22, null];
    expect(cell.capacity(table, 0)).toBe(2);
  });
  it('deals tables that can be won, and the way it finds works', () => {
    const random = seeded(3);
    let solved = 0;
    for (let i = 0; i < 25; i++) {
      const table = cell.deal(random);
      const steps = cell.solve(table);
      if (!steps) continue;
      solved++;
      cell.sendHome(table);
      for (const { card, to } of steps) {
        expect(cell.move(table, card, to)).toBe(true);
        cell.sendHome(table);
        expect(cell.isTable(table)).toBe(true);
      }
      expect(cell.isWon(table)).toBe(true);
    }

    expect(solved).toBeGreaterThan(18);
  });
});

describe('mini golf', () => {
  /** The fewest strokes a patient searcher needs from the tee, trying many angles and strengths. */
  const best = (index: number, random: () => number) => {
    const start = (): golf.State => ({ ...golf.create(), hole: index, x: golf.HOLES[index].tee[0], y: golf.HOLES[index].tee[1], card: Array(index).fill(1) });
    let states = [start()];
    for (let strokes = 1; strokes <= 6; strokes++) {
      const next: golf.State[] = [];
      for (const from of states) for (let i = 0; i < Math.max(12, 260 / states.length); i++) {
        const s = structuredClone(from);
        golf.hit(s, random() * Math.PI * 2, 0.15 + random() * 0.85);
        for (let n = 0; n < 1500; n++) {
          const event = golf.step(s, 1 / 120);
          if (event === 'in') return strokes;
          if (event === 'water' || event === 'limit' || !golf.moving(s)) break;
        }
        expect(s.x).toBeGreaterThan(0);
        expect(s.x).toBeLessThan(golf.WIDTH);
        if (!golf.moving(s) && s.strokes === strokes) next.push(s);
      }
      // One ball for each small patch of grass, so that ways around a wall are not forgotten.
      states = [...new Map(next.map((n) => [`${Math.round(n.x / 30)},${Math.round(n.y / 30)}`, n])).values()];
    }
    return 9;
  };
  it('can finish every hole near par', () => {
    const random = seeded(4);
    const found = golf.HOLES.map((_, i) => best(i, random));
    found.forEach((strokes, i) => expect(strokes, `hole ${i + 1}: ${found}`).toBeLessThanOrEqual(golf.HOLES[i].par + 1));
  }, 60_000);
  it('takes a stroke for water and stops at the limit', () => {
    const s: golf.State = { ...golf.create(), hole: 4, x: 60, y: 400, from: [60, 400] };
    golf.hit(s, -Math.PI / 2, 0.6);
    let event: golf.Event = null;
    while (event !== 'water') event = golf.step(s, 1 / 120);
    expect([s.x, s.y, s.strokes]).toEqual([60, 400, 2]);
    s.strokes = golf.LIMIT - 1;
    golf.hit(s, Math.PI / 2, 0.1);
    while (event !== 'limit') event = golf.step(s, 1 / 120);
    expect(s.card).toEqual([golf.LIMIT]);
  });
});

describe('air hockey', () => {
  /** A stand-in for the player: the same thinking, turned upside down. */
  const match = (top: hockey.Level, bottom: hockey.Level, seed: number) => {
    const random = seeded(seed);
    const s = hockey.create();
    const mirror: hockey.State = hockey.create();
    for (let i = 0; i < 120 * 900 && hockey.winner(s) === null; i++) {
      hockey.think(s, top, 1 / 120, random);
      const m = s.mallets[0];
      Object.assign(mirror.puck, { x: s.puck.x, y: hockey.HEIGHT - s.puck.y, vx: s.puck.vx, vy: -s.puck.vy });
      mirror.mallets[1] = { x: m.x, y: hockey.HEIGHT - m.y, vx: 0, vy: 0 };
      mirror.hold = s.hold;
      hockey.think(mirror, bottom, 1 / 120, random);
      s.mallets[0] = { ...mirror.mallets[1], y: hockey.HEIGHT - mirror.mallets[1].y, vy: -mirror.mallets[1].vy };
      hockey.step(s, 1 / 120);
      expect(Math.abs(s.puck.x)).toBeLessThan(hockey.WIDTH + 1);
    }
    return hockey.winner(s);
  };
  it('plays to seven, and a better level wins more', () => {
    let wins = 0;
    for (let seed = 0; seed < 10; seed++) {
      expect(match('medium', 'medium', seed)).not.toBeNull();
      if (match('hard', 'easy', seed) === 1) wins++;
    }
    expect(wins).toBeGreaterThan(8);
  }, 60_000);
});
