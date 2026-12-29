import { seeded } from '@gp/game-sdk';
import { describe, expect, it } from 'vitest';
import { choose, count, type Duel, type Level, type Move, type Position } from './boards/duel.ts';
import { place, SIZE } from './boards/go.ts';
import { game as backgammon, pips } from './backgammon/logic.ts';
import { game as breakthrough } from './breakthrough/logic.ts';
import { game as captureGo } from './capture-go/logic.ts';
import { LINES } from './cube-four/logic.ts';
import { game as cube } from './cube-four/logic.ts';
import { game as goNine, points2 } from './go-nine/logic.ts';
import { game as halma } from './star-halma/logic.ts';
import { game as hare } from './hare-and-hounds/logic.ts';
import { game as hedges, way } from './hedge-run/logic.ts';
import { game as hex } from './hex-board/logic.ts';
import { game as draughts } from './international-draughts/logic.ts';
import { game as konane } from './konane/logic.ts';
import { game as loa } from './lines-of-action/logic.ts';
import { game as morris } from './nine-mens-morris/logic.ts';
import { game as nim } from './nim/logic.ts';
import { game as order } from './order-and-chaos/logic.ts';
import { sow } from './oware/logic.ts';
import { game as shogi, check as shogiCheck } from './shogi/logic.ts';
import { game as sos } from './sos-game/logic.ts';
import { game as tafl } from './viking-chess/logic.ts';
import { game as tigers } from './tigers-and-goats/logic.ts';
import { game as turkish } from './turkish-draughts/logic.ts';
import { game as ur } from './royal-ur/logic.ts';
import { game as xiangqi, check as xiangqiCheck } from './xiangqi/logic.ts';

const all = Object.entries(import.meta.glob<{ game: Duel }>('./*/logic.ts', { eager: true }))
  .filter(([, m]) => m.game && 'cells' in m.game && 'open' in m.game).map(([path, m]) => [path.split('/')[1], m.game] as const);
const has = (moves: Move[], ...path: number[]) => moves.some((m) => `${m.path}` === `${path}`);

/** Plays to the end. Returns the winner, 0 for a draw. */
function run(game: Duel, seed: number, pick: (p: Position, random: () => number) => Move, look?: (p: Position) => void, limit = 900): number {
  const random = seeded(seed);
  let p = game.open();
  for (let t = 0; t < limit; t++) {
    const won = game.result(p);
    if (won !== null) return won;
    game.chance?.(p, random);
    look?.(p);
    const moves = game.moves(p);
    if (!moves.length) return p.turn === 1 ? 2 : 1;
    p = game.play(p, pick(p, random));
  }
  return -1;
}
describe('two player boards', () => {
  it('finds all thirty games', () => expect(all.length).toBe(30));

  it.each(all)('%s: any legal game stays on the board', (_, game) => {
    for (const seed of [1, 2, 3]) {
      run(game, seed, (p, random) => {
        const moves = game.moves(p);
        return moves[Math.floor(random() * moves.length)];
      }, (p) => {
        const before = JSON.stringify(p);
        for (const move of game.moves(p).slice(0, 40)) {
          for (const i of move.path) expect(i).toBeLessThan(game.cells.length);
          game.play(p, move);
        }
        expect(JSON.stringify(p)).toBe(before);
        for (let i = 0; i < game.cells.length; i++) game.look(p, i);
      }, 60);
    }
  });

  it.each(all)('%s: the computer plays legal moves on every level', (_, game) => {
    for (const level of ['easy', 'medium', 'hard'] as Level[]) {
      const random = seeded(5);
      let p = game.open();
      for (let t = 0; t < 4; t++) {
        game.chance?.(p, random);
        const move = choose(game, p, level, random, 40);
        expect(has(game.moves(p), ...move.path)).toBe(true);
        p = game.play(p, move);
      }
    }
  }, 60_000);
});

describe('rules of the boards', () => {
  const clear = (game: Duel, put: Record<number, number>, turn: 1 | 2 = 1, n = {}): Position => {
    const p = game.open();
    return { b: p.b.map((_, i) => put[i] ?? 0), turn, n: { ...p.n, ...n } };
  };
  it('go: a stone without free neighbours goes, suicide is refused, the ko waits', () => {
    const b = Array<number>(SIZE * SIZE).fill(0);
    [b[1], b[9]] = [2, 1];
    expect(place([...b], 0, 2)).toEqual([]);
    b[9] = 2;
    expect(place([...b], 0, 1)).toBeNull();
    const ko = clear(goNine, { 1: 1, 9: 1, 19: 1, 2: 2, 12: 2, 20: 2, 10: 2 });
    const after = goNine.play(ko, { path: [11] });
    expect(after.b[10]).toBe(0);
    expect(has(goNine.moves(after), 10)).toBe(false);
    expect(points2(goNine.open().b, 2)).toBe(6.5);
  });
  it('capture go: the first stone taken ends the game', () => {
    const p = clear(captureGo, { 0: 2, 1: 1 });
    expect(captureGo.result(captureGo.play(p, { path: [9] }))).toBe(1);
  });
  it('chinese chess and shogi start with the known number of moves', () => {
    expect(xiangqi.moves(xiangqi.open()).length).toBe(44);
    expect(shogi.moves(shogi.open()).length).toBe(30);
    // Generals facing each other on an open file is check for both.
    expect(xiangqiCheck(clear(xiangqi, { 4: 11, 85: 1 }).b, 1)).toBe(true);
    const p = clear(shogi, { 4: 28, 13: 1, 76: 8 }, 2);
    expect(shogiCheck(p.b, 2)).toBe(true);
  });
  it('shogi: no second pawn in a column', () => {
    const p = clear(shogi, { 4: 28, 76: 8, 54: 1, 81: 1 });
    const drops = shogi.moves(p).filter((m) => m.path[0] === 81);
    expect(drops.length).toBeGreaterThan(50);
    expect(drops.every((m) => m.path[1] % 9 !== 0 && m.path[1] > 8)).toBe(true);
  });
  it('draughts: the longest capture is compulsory, men differ in capturing backwards', () => {
    expect(draughts.moves(draughts.open()).length).toBe(9);
    // One man could take one piece, the other two.
    const p = clear(draughts, { 72: 1, 63: 2, 45: 2, 78: 1, 67: 2 });
    expect(draughts.moves(p).every((m) => m.take!.length === 2)).toBe(true);
    expect(draughts.moves(clear(draughts, { 45: 1, 56: 2 })).some((m) => m.take)).toBe(true);
    expect(turkish.moves(clear(turkish, { 27: 1, 35: 2 })).some((m) => m.take)).toBe(false);
    expect(turkish.moves(clear(turkish, { 27: 1, 28: 2 })).every((m) => m.take)).toBe(true);
  });
  it('backgammon: 167 steps at the start, blocked points stay blocked', () => {
    const p = backgammon.open();
    expect([pips(p.b, 1), pips(p.b, 2)]).toEqual([167, 167]);
    Object.assign(p.n, { roll: 0, x: 5, y: 5, u: 4, v: 0 });
    expect(has(backgammon.moves(p), 23, 18)).toBe(false);
    expect(has(backgammon.moves(p), 12, 7)).toBe(true);
  });
  it('morris: a mill takes a piece that is not in a mill', () => {
    const p = clear(morris, { 0: 1, 1: 1, 8: 2, 9: 2, 10: 2, 20: 2 }, 1, { h1: 1, h2: 0 });
    expect(morris.moves(p).filter((m) => m.path[0] === 2).map((m) => m.take)).toEqual([[20]]);
  });
  it('oware: twos and threes are taken, but never everything', () => {
    const p: Position = { b: [0, 0, 0, 0, 0, 2, 1, 1, 0, 0, 0, 5, 0, 0], turn: 1, n: { q: 0 } };
    expect(sow(p, 5).got).toBe(4);
    p.b[11] = 0;
    expect(sow(p, 5).got).toBe(0);
  });
  it('cube four: 76 lines, seven through corners and centre', () => {
    expect(LINES.length).toBe(76);
    const through = Array.from({ length: 64 }, (_, i) => LINES.filter((line) => line.includes(i)).length);
    expect(through.filter((v) => v === 7).length).toBe(16);
    expect(through.filter((v) => v === 4).length).toBe(48);
    expect(cube.result(cube.play(clear(cube, { 0: 1, 21: 1, 42: 1 }), { path: [63] }))).toBe(1);
  });
  it('nim: the second player always wins against any play on hard', () => {
    for (let seed = 1; seed < 40; seed++) {
      expect(run(nim, seed, (p, random) => (p.turn === 2 ? choose(nim, p, 'hard', random) : nim.moves(p)[Math.floor(random() * nim.moves(p).length)]))).toBe(2);
    }
  });
  it('hex: a full game always has a winner', () => {
    for (let seed = 1; seed < 20; seed++) expect(run(hex, seed, (p, random) => hex.moves(p)[Math.floor(random() * hex.moves(p).length)])).toBeGreaterThan(0);
  });
  it('hare and hounds: hounds never step back', () => {
    const p = clear(hare, { 5: 1, 4: 1, 6: 1, 10: 2 });
    expect(hare.moves(p).every((m) => m.path[1] > 3)).toBe(true);
  });
  it('tigers and goats: four tigers, twenty goats, jumps along the lines', () => {
    const p = tigers.open();
    expect([count(p.b, 2), p.n.h, tigers.moves(p).length]).toEqual([4, 20, 21]);
    const q = clear(tigers, { 0: 2, 6: 1, 1: 1 }, 2);
    expect(tigers.moves(q).filter((m) => m.take).map((m) => m.path[1]).sort()).toEqual([12, 2]);
  });
  it('viking chess: pieces are caught between two, the king on the throne needs four', () => {
    const p = clear(tafl, { 24: 4, 23: 1, 11: 1 });
    expect(tafl.moves(p).some((m) => m.take)).toBe(false);
    const q = clear(tafl, { 24: 4, 16: 2, 15: 1, 3: 1, 10: 1 });
    expect(tafl.moves(q).filter((m) => m.take?.includes(16)).map((m) => m.path[1])).toContain(17);
    expect(tafl.moves(q).some((m) => [0, 6, 42, 48, 24].includes(m.path[1]))).toBe(false);
  });
  it('hedge run: nobody can be locked in', () => {
    run(hedges, 3, (p, random) => {
      const plant = hedges.moves(p).filter((m) => m.path[0] >= 49);
      const list = plant.length ? plant : hedges.moves(p);
      return list[Math.floor(random() * list.length)];
    }, (p) => {
      expect(way(p.b, 1)).toBeLessThan(99);
      expect(way(p.b, 2)).toBeLessThan(99);
    }, 40);
  });
  it('small rules', () => {
    expect(halma.cells.length).toBe(121);
    expect(count(halma.open().b, 1)).toBe(10);
    expect(konane.moves(konane.open()).length).toBe(2);
    // Eight pieces on an edge line of six: a piece moves as many squares as pieces stand on the line.
    expect(has(loa.moves(loa.open()), 57, 41)).toBe(true);
    expect(breakthrough.moves(clear(breakthrough, { 36: 1, 28: 2 })).length).toBe(2);
    expect(ur.moves({ ...ur.open(), n: { roll: 0, d: 0 } })[0].name).toBe('pass');
    const five = clear(order, { 0: 2, 1: 2, 2: 2, 3: 2 }, 2);
    expect(order.result(order.play(five, { path: [4], name: '○' }))).toBe(1);
    const line = clear(sos, { 0: 1, 1: 2 });
    expect(sos.play(line, { path: [2], name: 'S' }).turn).toBe(1);
  });
});

describe('strength', () => {
  it.each(['clobber', 'breakthrough', 'cube-four', 'oware'])('%s: medium beats random play', (slug) => {
    const game = all.find(([s]) => s === slug)![1];
    let won = 0;
    for (let seed = 1; seed < 7; seed++) {
      if (run(game, seed, (p, random) => (p.turn === 2 ? choose(game, p, 'medium', random, 60) : game.moves(p)[Math.floor(random() * game.moves(p).length)])) === 2) won++;
    }
    expect(won).toBeGreaterThan(4);
  }, 60_000);
});
