import { describe, expect, it } from 'vitest';
import { seeded } from '@gp/game-sdk';
import * as blocks from './block-fit/logic.ts';
import * as bubbles from './bubble-pop/logic.ts';
import * as cafe from './corner-cafe/logic.ts';
import { texts } from './corner-cafe/texts.ts';
import * as crates from './crate-keeper/logic.ts';
import { LEVELS } from './crate-keeper/levels.ts';
import * as defense from './crystal-defense/logic.ts';
import * as four from './four-in-a-row/logic.ts';
import * as highway from './highway-dash/logic.ts';
import * as solitaire from './klondike-solitaire/logic.ts';
import * as picture from './picture-logic/logic.ts';
import * as pouring from './color-pour/logic.ts';
import * as reversi from './reversi/logic.ts';
import * as road from './river-road/logic.ts';
import * as stack from './sky-stack/logic.ts';
import * as patrol from './star-patrol/logic.ts';
import * as triple from './triple-tiles/logic.ts';

const DT = 1 / 120;

describe('klondike', () => {
  const table = (): solitaire.Table => ({ draw: 1, stock: [], waste: [], homes: [[], [], [], []], columns: Array.from({ length: 7 }, () => ({ cards: [], hidden: 0 })) });
  it('deals 52 cards and moves runs by the rules', () => {
    const dealt = solitaire.deal(1, seeded(1));
    expect(solitaire.isTable(dealt)).toBe(true);
    expect(dealt.stock).toHaveLength(24);
    const t = table();
    t.columns[0] = { cards: [40, 12 + 13, 11], hidden: 1 }; // hidden card, king of hearts, queen of spades
    t.columns[1] = { cards: [10 + 13], hidden: 0 }; // jack of hearts
    t.columns[2] = { cards: [10 + 39], hidden: 0 }; // jack of clubs
    expect(solitaire.move(t, 49, { kind: 'column', i: 0 })).toBe(false); // black on black
    expect(solitaire.move(t, 23, { kind: 'column', i: 0 })).toBe(true);
    expect(solitaire.move(t, 11, { kind: 'column', i: 3 })).toBe(false); // only kings go to a free column
    expect(solitaire.move(t, 25, { kind: 'column', i: 3 })).toBe(true);
    expect(t.columns[3].cards).toEqual([25, 11, 23]);
    expect(t.columns[0]).toEqual({ cards: [40], hidden: 0 });
  });
  it('turns three cards and brings the same order back', () => {
    const t = table();
    Object.assign(t, { draw: 3, stock: [1, 2, 3, 4] });
    solitaire.turn(t);
    expect(t.waste).toEqual([4, 3, 2]);
    solitaire.turn(t);
    solitaire.turn(t);
    expect([t.stock, t.waste]).toEqual([[1, 2, 3, 4], []]);
  });
  it('can be won by always taking the suggested moves in a fair share of deals', () => {
    let won = 0;
    for (let seed = 0; seed < 60; seed++) {
      const t = solitaire.deal(1, seeded(seed));
      for (let idle = 0; idle < 60 && !solitaire.isWon(t); ) {
        const tops = [...t.columns.flatMap((c) => c.cards.slice(c.hidden, c.hidden + 1)), ...t.columns.flatMap((c) => c.cards.slice(-1)), ...t.waste.slice(-1)];
        const useful = tops.find((card) => {
          const to = solitaire.bestTarget(t, card);
          const from = t.columns.find((c) => c.cards.includes(card));
          return to && (to.kind === 'home' || !from || (from.hidden > 0 && from.cards[from.hidden] === card));
        });
        if (useful !== undefined && solitaire.move(t, useful, solitaire.bestTarget(t, useful)!)) idle = 0;
        else {
          idle++;
          if (!solitaire.turn(t)) break;
        }
      }
      if (solitaire.isWon(t)) won++;
      expect(solitaire.isTable(t)).toBe(true);
    }
    expect(won).toBeGreaterThan(4);
  });
});

describe('colour pour', () => {
  it('pours only onto the same colour and only as much as fits', () => {
    const a = [1, 2, 2, 2];
    const b = [3, 2, 2];
    expect(pouring.pour(a, b)).toBe(1);
    expect([a, b]).toEqual([[1, 2, 2], [3, 2, 2, 2]]);
    expect(pouring.pour(b, a)).toBe(1);
    expect(pouring.pour([1], [2])).toBe(0);
  });
  it('every level is the same each time and its solution works', () => {
    for (const level of [1, 2, 3, 7, 12, 20, 29, 60]) {
      const tubes = pouring.makeLevel(level);
      expect(pouring.makeLevel(level)).toEqual(tubes);
      expect(pouring.isTubes(tubes, level)).toBe(true);
      for (const [from, to] of pouring.solve(tubes)!) expect(pouring.pour(tubes[from], tubes[to])).toBeGreaterThan(0);
      expect(pouring.isSolved(tubes)).toBe(true);
    }
  });
});

describe('picture logic', () => {
  it('deduces what a line allows', () => {
    expect(picture.deduce([3], [0, 0, 0, 0, 0])).toEqual([0, 0, 1, 0, 0]);
    expect(picture.deduce([1, 1], [1, 0, 0, 0, 0])).toEqual([1, 2, 0, 0, 0]);
    expect(picture.deduce([2], [1, 2, 0, 0, 0])).toBeNull();
    expect(picture.clue([true, true, false, true])).toEqual([2, 1]);
  });
  it.each([5, 10, 15])('makes %i wide puzzles that need no guessing', (size) => {
    for (let seed = 0; seed < 15; seed++) {
      const drawn = picture.generate(size, seeded(seed));
      expect(picture.solve(picture.cluesOf(drawn, size))).toEqual(drawn);
      expect(picture.isComplete(drawn.map((v) => (v ? 1 : 2)), picture.cluesOf(drawn, size))).toBe(true);
    }
  });
});

it('every crate level is closed and can be solved', () => {
  expect(new Set(LEVELS.map(String)).size).toBe(LEVELS.length);
  for (const rows of LEVELS) {
    const { level, position } = crates.parse(rows);
    expect(rows.every((row) => row.length === level.width && row.startsWith('#') && row.endsWith('#'))).toBe(true);
    expect(`${rows[0]}${rows.at(-1)}`).toMatch(/^#+$/);
    expect(level.goals.length).toBe(position.crates.length);
    expect(crates.solve(level, position)).toBeGreaterThan(2);
  }
});

describe('reversi', () => {
  it('turns discs in every direction and knows the four opening moves', () => {
    expect(reversi.movesFor(reversi.opening(), 1).sort((a, b) => a - b)).toEqual([19, 26, 37, 44]);
    const next = reversi.put(reversi.opening(), 19, 1);
    expect([reversi.total(next, 1), reversi.total(next, 2)]).toEqual([4, 1]);
  });
  it('hard beats easy', () => {
    let wins = 0;
    for (let seed = 0; seed < 4; seed++) {
      const random = seeded(seed);
      let board = reversi.opening();
      let disc: reversi.Disc = seed % 2 ? 1 : 2;
      for (let passes = 0; passes < 2; disc = reversi.other(disc)) {
        if (!reversi.movesFor(board, disc).length) {
          passes++;
          continue;
        }
        passes = 0;
        const move = reversi.chooseMove(board, disc, disc === 1 ? 'hard' : 'easy', random);
        expect(reversi.movesFor(board, disc)).toContain(move);
        board = reversi.put(board, move, disc);
      }
      if (reversi.total(board, 1) > reversi.total(board, 2)) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(3);
  });
});

describe('four in a row', () => {
  const board = (...columns: [number, four.Disc][]) => {
    const b: four.Disc[] = Array(42).fill(0);
    for (const [column, disc] of columns) b[four.landing(b, column)] = disc;
    return b;
  };
  it('has 69 lines, takes a win and blocks one', () => {
    expect(four.LINES).toHaveLength(69);
    const b = board([0, 1], [1, 1], [2, 1], [0, 2], [1, 2]);
    expect(four.chooseMove(b, 2, 'medium', () => 0)).toBe(3);
    expect(four.chooseMove(b, 1, 'medium', () => 0)).toBe(3);
  });
  it('hard answers quickly enough and beats easy', () => {
    let wins = 0;
    for (let seed = 0; seed < 4; seed++) {
      const random = seeded(seed);
      const b = board();
      let disc: four.Disc = seed % 2 ? 1 : 2;
      while (!four.winner(b) && b.includes(0)) {
        const cell = four.landing(b, four.chooseMove(b, disc, disc === 1 ? 'hard' : 'easy', random));
        expect(cell).toBeGreaterThanOrEqual(0);
        b[cell] = disc;
        disc = (3 - disc) as four.Disc;
      }
      const line = four.winner(b);
      if (line && b[line[0]] === 1) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(3);
  });
});

describe('block fit', () => {
  it('clears crossing lines once and counts them both', () => {
    const board: blocks.Board = Array(64).fill(0);
    for (let i = 1; i < 8; i++) board[i] = board[i * 8] = 1;
    const result = blocks.place(board, { shape: 0, colour: 2 }, 0, 0, 0);
    expect(result.cleared).toHaveLength(15);
    expect(result.points).toBe(41);
    expect(result.board.some(Boolean)).toBe(false);
    expect(blocks.fits(board, 1, 7, 7)).toBe(false);
  });
  it('always deals something that fits while there is room', () => {
    const board: blocks.Board = Array(64).fill(1);
    board[10] = 0;
    for (let seed = 0; seed < 50; seed++) expect(blocks.deal(board, seeded(seed)).some((p) => blocks.hasRoom(board, p.shape))).toBe(true);
  });
});

describe('bubble pop', () => {
  it('a simple player lasts a while and the board stays consistent', () => {
    const random = seeded(5);
    const state = bubbles.create(random);
    let shots = 0;
    for (let lost = false; !lost && shots < 120; shots++) {
      let best = { angle: 0, value: -1, row: 0, column: 0 };
      for (let angle = -1.3; angle <= 1.3; angle += 0.05) {
        const { row, column } = bubbles.trace(state, angle);
        expect(state.rows[row]?.[column] ?? null).toBeNull();
        const same = bubbles.neighbours(state.shift, row, column).filter(([r, c]) => state.rows[r]?.[c] === state.current).length;
        const value = same * 10 - row;
        if (value > best.value || best.value === -1) best = { angle, value, row, column };
      }
      lost = bubbles.settle(state, best.row, best.column, random).lost;
      expect(state.rows.every((row) => row.length === bubbles.COLUMNS)).toBe(true);
    }
    expect(shots).toBeGreaterThan(40);
    expect(state.score).toBeGreaterThan(300);
  });
  it('drops what is no longer attached', () => {
    const state = bubbles.create(seeded(1));
    const empty = () => Array<number | null>(10).fill(null);
    state.rows = [[1, 0, 0, 1, 1, 1, 1, 1, 1, 1], empty()];
    state.shift = 0;
    state.rows[1][1] = 2; // hangs below the two zeros
    state.current = 0;
    const result = bubbles.settle(state, 1, 0, seeded(1));
    expect(result.popped).toHaveLength(3);
    expect(result.fell).toEqual([{ row: 1, column: 1, colour: 2 }]);
  });
});

it('triple tiles: the known order clears every level', () => {
  for (const level of [1, 2, 3, 5, 8, 11, 20, 50]) {
    const { tiles, order } = triple.makeLevel(level);
    expect(tiles.length % 3).toBe(0);
    expect(tiles.length).toBeGreaterThanOrEqual(Math.min(90, triple.tilesAt(level) - 6));
    expect(tiles.every((t) => t.x >= 0 && t.y >= 0 && t.x <= triple.COLUMNS - 2 && t.y <= triple.ROWS - 2)).toBe(true);
    let left = [...tiles];
    let tray: number[] = [];
    for (const id of order) {
      const tile = left.find((t) => t.id === id)!;
      expect(triple.isFree(tile, left)).toBe(true);
      left = left.filter((t) => t !== tile);
      ({ tray } = triple.addToTray(tray, tile.kind));
      expect(tray.length).toBeLessThan(triple.TRAY);
    }
    expect([left, tray]).toEqual([[], []]);
  }
});

it('star patrol: an evading player survives, a sleeping one does not', () => {
  const play = (move: boolean, seed: number) => {
    const random = seeded(seed);
    const s = patrol.create();
    while (s.lives > 0 && s.time < 90) {
      let dx = 0;
      if (move) {
        const danger = (x: number) => [...s.enemies, ...s.bullets].reduce((sum, e) => sum + (e.y > s.y - 190 && e.y < s.y + 30 ? Math.max(0, 62 - Math.abs(e.x - x)) : 0), Math.abs(x - 180) * 0.02);
        const spots = [s.x - 45, s.x - 20, s.x, s.x + 20, s.x + 45].filter((x) => x > 18 && x < patrol.WIDTH - 18);
        dx = Math.sign(spots.sort((a, b) => danger(a) - danger(b))[0] - s.x) * patrol.SPEED * DT;
      }
      patrol.step(s, DT, dx, 0, random);
    }
    return s;
  };
  const good = [1, 2, 3].map((seed) => play(true, seed).time);
  const lazy = [1, 2, 3].map((seed) => play(false, seed).time);
  expect(Math.max(...good)).toBeGreaterThan(40);
  expect(Math.min(...lazy)).toBeLessThan(Math.max(...good));
});

it('river road: a careful player gets far', () => {
  const run = (seed: number) => {
    const random = seeded(seed);
    const s = road.create(random);
    let wait = 0;
    while (!s.dead && s.best < 60 && s.time < 200) {
      if ((wait -= DT) <= 0) {
        // Tries each step on a copy and looks a moment ahead.
        const safe = (direction: 'up' | 'left' | 'right' | null) => {
          const copy = structuredClone(s);
          if (direction && !road.hop(copy, direction, seeded(1))) return false;
          for (let i = 0; i < 50; i++) road.step(copy, DT);
          return !copy.dead;
        };
        const middle = s.x > 4.5 ? 'left' as const : 'right' as const;
        const direction = (['up', ...(Math.abs(s.x - 4) > 0.6 ? [middle] : []), null, 'left', 'right'] as const).find(safe);
        if (direction) road.hop(s, direction, random);
        wait = 0.14;
      }
      road.step(s, DT);
    }
    return s.best;
  };
  const far = [1, 2, 3, 4].map(run).sort((a, b) => a - b);
  expect(far[2]).toBeGreaterThan(25);
});

it('sky stack: exact drops keep the width, misses end the run', () => {
  const s = stack.create();
  for (let floor = 0; floor < 40; floor++) {
    for (let i = 0; Math.abs(s.moving.x - s.floors.at(-1)!.x) > 4.5; i++) {
      stack.step(s, DT);
      expect(i).toBeLessThan(2000);
    }
    expect(stack.drop(s)?.perfect).toBe(true);
  }
  expect(s.floors.at(-1)!.width).toBe(stack.START);
  s.moving.x = s.floors.at(-1)!.x + 40;
  expect(stack.drop(s)!.cut!.width).toBeCloseTo(40);
  s.moving.x = s.floors.at(-1)!.x + s.moving.width + 1;
  expect(stack.drop(s)).toBeNull();
});

it('highway dash: there is always a way through the traffic', () => {
  for (let seed = 0; seed < 5; seed++) {
    const random = seeded(seed);
    const s = highway.create();
    let goal = 1;
    let wait = 0;
    for (let time = 0; time < 90 && s.lives; time += DT) {
      const steer = (state: highway.State, lane: number) => Math.max(-1, Math.min(1, (highway.laneX(lane) - state.x) / 8));
      if ((wait -= DT) <= 0) {
        // Tries pairs of lanes on a copy, using only the traffic that is already on the road.
        const survives = (first: number, second: number) => {
          const copy = { ...structuredClone(s), ahead: Infinity, safe: 0 };
          let far = 0;
          for (; far < 1.5 && copy.lives === s.lives; far += 1 / 60) highway.step(copy, 1 / 60, steer(copy, far < 0.35 ? first : second), false, () => 0);
          return far;
        };
        const pairs = [0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].map((b) => ({ a, value: survives(a, b) - Math.abs(highway.laneX(a) - s.x) / 1e4 })));
        goal = pairs.sort((p, q) => q.value - p.value)[0].a;
        wait = 0.15;
      }
      highway.step(s, DT, steer(s, goal), false, random);
    }
    expect(s.metres, `seed ${seed}`).toBeGreaterThan(1200);
  }
});

describe('crystal defense', () => {
  const play = (map: defense.MapName, spend: boolean) => {
    const s = defense.create(map);
    const cells = defense.pathCells(map);
    const spots = Array.from({ length: 96 }, (_, i) => ({ x: i % 12, y: Math.floor(i / 12) }))
      .filter(({ x, y }) => !cells.has(y * 12 + x))
      .map((spot) => ({ ...spot, near: [...cells].filter((c) => Math.hypot((c % 12) - spot.x, Math.floor(c / 12) - spot.y) < 2.1).length }))
      .sort((a, b) => b.near - a.near);
    const order: defense.TowerKind[] = ['bolt', 'bolt', 'cannon', 'frost', 'bolt', 'cannon'];
    for (let i = 0; i < 2_000_000; i++) {
      if (defense.isQuiet(s)) {
        while (spend) {
          const kind = order[s.towers.length % order.length];
          const weakest = [...s.towers].sort((a, b) => a.level - b.level)[0];
          if (s.towers.length > 5 && weakest.level < 4 && weakest.level * 5 < s.towers.length) {
            if (!defense.upgrade(s, weakest)) break;
          } else if (!spots.some(({ x, y }) => defense.build(s, kind, x, y))) break;
        }
        if (!defense.callWave(s)) break;
      }
      const { outcome } = defense.step(s, 1 / 60);
      if (outcome === 'won' || outcome === 'lost') return { outcome, wave: s.wave, lives: s.lives };
    }
    return { outcome: 'stuck', wave: s.wave, lives: s.lives };
  };
  it('is lost without towers and can be won with sensible ones', () => {
    expect(play('easy', false)).toMatchObject({ outcome: 'lost', wave: 2 });
    expect(play('easy', true)).toMatchObject({ outcome: 'won' });
    expect(play('hard', true).wave).toBeGreaterThan(9);
  });
  it('gives back less than was paid', () => {
    const s = defense.create('easy');
    expect(defense.build(s, 'bolt', 0, 1)).toBe(false); // on the path
    expect(defense.build(s, 'bolt', 0, 0)).toBe(true);
    defense.upgrade(s, s.towers[0]);
    defense.sell(s, s.towers[0]);
    expect(s.gold).toBeLessThan(160);
    expect(s.gold).toBeGreaterThan(100);
  });
});

describe('corner café', () => {
  const season = (seed: number, plan: (s: cafe.State) => void) => {
    const random = seeded(seed);
    const s = cafe.create(random);
    while (s.day <= cafe.DAYS) {
      plan(s);
      while (!cafe.canOpen(s)) s.plan.cups = cafe.CUPS[cafe.CUPS.indexOf(s.plan.cups) - 1];
      cafe.openShop(s, random);
    }
    return s.cash;
  };
  it('rewards planning', () => {
    const mean = (plan: (s: cafe.State) => void) => [1, 2, 3, 4, 5, 6].reduce((sum, seed) => sum + season(seed, plan), 0) / 6;
    const careless = mean((s) => (s.plan = { price: 6, cups: 100, flyers: 0 }));
    const still = mean((s) => (s.plan = { price: 3, cups: 30, flyers: 0 }));
    const careful = mean((s) => {
      for (const name of ['machine', 'terrace', 'cake'] as const) if (s.cash > cafe.UPGRADES[name] + 50 && s.day < 11) cafe.buy(s, name);
      s.plan = { price: s.owned.includes('cake') ? 4 : 3.5, cups: 0, flyers: s.cash > 80 ? 1 : 0 };
      const wish = cafe.demand(s, s.forecast);
      s.plan.cups = cafe.CUPS.find((n) => n >= wish) ?? 200;
    });
    console.log('café', { careless, still, careful });
    expect(careless).toBeLessThan(still);
    expect(careful).toBeGreaterThan(still * 1.25);
  });
  it('has every text in every language', () => {
    for (const words of Object.values(texts)) {
      expect(Object.keys(words)).toEqual(Object.keys(texts.en));
      for (const [key, text] of Object.entries(words)) expect(text.match(/\{\w+\}/g) ?? [], key).toEqual(texts.en[key as keyof typeof texts.en].match(/\{\w+\}/g) ?? []);
    }
  });
});
