import { seeded } from '@gp/game-sdk';
import { describe, expect, it } from 'vitest';
import * as burger from './burger-counter/logic.ts';
import * as hills from './bumpy-hills/logic.ts';
import * as cannon from './cannon-merge/logic.ts';
import * as checkers from './checkers/logic.ts';
import * as road from './coast-road/logic.ts';
import * as hive from './honey-hive/logic.ts';
import * as mahjong from './mahjong-solitaire/logic.ts';
import * as meteor from './meteor-shield/logic.ts';
import * as circuit from './pocket-circuit/logic.ts';
import * as farm from './pocket-farm/logic.ts';
import * as spider from './spider-solitaire/logic.ts';
import * as fort from './toy-fort/logic.ts';

/** Every number the game pages mention has to come from the game itself. */
describe('facts on the game pages', () => {
  it('match the code', () => {
    expect([road.START_TIME, road.STAGE, road.bonusFor(1), road.bonusFor(6), road.bonusFor(7), road.bonusFor(20)]).toEqual([40, 1200, 26, 21, 20, 20]);
    expect(Math.floor((hills.canAt(0) - 80) / hills.METRE)).toBe(61);
    expect(hills.canAt(2) - hills.canAt(1)).toBeGreaterThan(hills.canAt(1) - hills.canAt(0));
    expect(circuit.LAPS).toBe(5);
    expect([fort.START_STARS, fort.WAVES, fort.ROWS, fort.TOYS.box.cost, fort.TOYS.box.every, fort.TOYS.popper.wait, fort.TOYS.wall.wait]).toEqual([125, 10, 5, 50, 8, 4, 16]);
    expect(fort.TOYS.wall.hp / fort.TOYS.popper.hp).toBeGreaterThan(10);
    expect([meteor.AMMO, meteor.BASES.length, meteor.HOMES.length]).toEqual([10, 3, 6]);
    expect([cannon.damage(2) / cannon.damage(1), cannon.MAX_LEVEL, cannon.LIVES, cannon.priceOf({ bought: 0 }), cannon.priceOf({ bought: 1 })]).toEqual([2.3, 12, 10, 20, 23]);
    expect([hive.MAKERS.length, hive.GROWTH, hive.DOUBLE_AT, hive.AWAY_HOURS, hive.AWAY_SHARE, hive.BLOOM_SECONDS]).toEqual([7, 1.15, 25, 8, 0.5, 30]);
    expect(farm.KINDS.map((crop) => farm.CROPS[crop].seconds)).toEqual([6, 14, 28, 55]);
    const rate = farm.KINDS.map((crop) => (farm.CROPS[crop].price - farm.CROPS[crop].seed) / farm.CROPS[crop].seconds);
    expect([...rate].sort((a, b) => a - b)).toEqual(rate);
    expect([farm.START_FIELDS, farm.FIELDS, farm.SEASON, farm.ORDER_BONUS]).toEqual([6, 16, 300, 1.75]);
    expect([0, 3, 4, 8, 12, 40].map(burger.known)).toEqual([3, 3, 4, 5, 6, 6]);
    expect([burger.LIVES, burger.SEATS, checkers.QUIET_LIMIT, mahjong.KINDS]).toEqual([3, 3, 80, 34]);
  });
});

describe('coast road', () => {
  it('slows down off the road, adds time at a checkpoint and ends at zero', () => {
    const s = road.create();
    const random = seeded(1);
    for (let i = 0; i < 600; i++) {
      s.cars = [];
      road.step(s, 1 / 60, 0, false, random);
    }
    const fast = s.speed;
    expect(fast).toBeGreaterThan(30);
    s.x = 1.6;
    s.cars = [];
    for (let i = 0; i < 120; i++) road.step(s, 1 / 60, 0, false, random);
    expect(s.speed).toBeLessThan(25);
    Object.assign(s, { z: road.STAGE - 1, speed: 60, x: 0, time: 5, cars: [] });
    let event: road.Event = null;
    while (event !== 'stage') event = road.step(s, 1 / 60, 0, false, random);
    expect(s.time).toBeGreaterThan(5 + road.bonusFor(1) - 1);
    s.time = 0.01;
    for (let i = 0; i < 2000 && event !== 'end'; i++) event = road.step(s, 1 / 60, 0, false, random);
    expect(event).toBe('end');
  });
  it('loses speed on a crash', () => {
    const s = road.create();
    Object.assign(s, { speed: 60, cars: [{ z: 5, lane: 1, speed: 20, colour: 0 }] });
    expect(road.step(s, 1 / 60, 0, false, seeded(2))).toBe('crash');
    expect(s.speed).toBeCloseTo(8);
  });
});

describe('bumpy hills', () => {
  it('drives, burns fuel, refills at a can and ends on its head', () => {
    const s = hills.create();
    let event: hills.Event = null;
    let low = hills.TANK;
    for (let i = 0; i < 120 * 60 && event !== 'can'; i++) {
      event = hills.step(s, 1 / 120, 1);
      if (event !== 'can') low = s.fuel;
    }
    expect(event).toBe('can');
    expect(low).toBeLessThan(90);
    expect(s.fuel).toBe(hills.TANK);
    s.a = Math.PI;
    expect(hills.step(s, 1 / 120, 0)).toBe('crash');
  });
  it('stops when the tank is empty', () => {
    const s = hills.create();
    s.fuel = 0;
    let event: hills.Event = null;
    for (let i = 0; i < 1200 && !event; i++) event = hills.step(s, 1 / 120, 1);
    expect(event).toBe('empty');
  });
});

describe('pocket circuit', () => {
  it.each(['easy', 'medium', 'hard'] as const)('has three rivals that finish the %s track', (track) => {
    const s = circuit.create(track);
    for (let i = 0; i < 120 * 160 && s.cars.slice(1).some((car) => !car.done); i++) circuit.step(s, 1 / 120, 0, true);
    expect(s.cars.slice(1).every((car) => car.done > 20)).toBe(true);
    expect(s.cars[0].lap).toBeLessThan(1);
    expect(circuit.place(s)).toBe(4);
  });
  it('keeps the road away from the edge and from itself', () => {
    for (const points of Object.values(circuit.TRACKS)) {
      points.forEach(([x, y], i) => {
        expect(Math.min(x, y, circuit.WIDTH - x, circuit.HEIGHT - y)).toBeGreaterThan(circuit.ROAD);
        points.forEach(([a, b], j) => {
          const apart = Math.min(Math.abs(i - j), circuit.POINTS - Math.abs(i - j));
          if (apart > 24) expect(Math.hypot(a - x, b - y), `${i} ${j}`).toBeGreaterThan(circuit.ROAD * 1.9);
        });
      });
    }
  });
});

describe('toy fort', () => {
  it('takes stars, waits before the next one and never stacks two toys', () => {
    const s = fort.create('easy');
    expect(fort.place(s, 'box', 0, 0)).toBe(true);
    expect(s.stars).toBe(fort.START_STARS - 50);
    expect(fort.place(s, 'box', 1, 0)).toBe(false);
    s.waits.box = 0;
    expect(fort.place(s, 'box', 0, 0)).toBe(false);
  });
  it('loses without toys, after the marbles have saved each lane once', () => {
    const s = fort.create('easy');
    let event: fort.Event = null;
    const random = seeded(4);
    while (event !== 'lost' && event !== 'won') event = fort.step(s, 1 / 60, random);
    expect(event).toBe('lost');
    expect(s.marbles).toContain('gone');
  });
  it('grows its waves and brings giants in waves 5 and 10', () => {
    for (let wave = 2; wave <= fort.WAVES; wave++) expect(fort.waveOf(wave, 'easy').length).toBeGreaterThanOrEqual(fort.waveOf(wave - 1, 'easy').length - 1);
    expect([5, 10].every((wave) => fort.waveOf(wave, 'easy').includes('giant'))).toBe(true);
    expect(fort.waveOf(9, 'hard')).not.toContain('giant');
  });
});

describe('meteor shield', () => {
  it('fires from the nearest base, runs out of rockets and catches meteors in a blast', () => {
    const s = meteor.create();
    expect(meteor.fire(s, 30, 200)).toBe(true);
    expect(s.ammo).toEqual([9, 10, 10]);
    s.blasts = [{ x: 100, y: 100, age: 0.4 }];
    s.meteors = [{ x: 110, y: 100, fromX: 110, vx: 0, vy: 1, splits: 0 }];
    expect(meteor.step(s, 1 / 60, seeded(1))).toBe('kill');
    expect(s.score).toBe(25);
    s.ammo = [0, 0, 0];
    expect(meteor.fire(s, 30, 200)).toBe(false);
  });
  it('is lost without defence', () => {
    const s = meteor.create();
    const random = seeded(9);
    let event: meteor.Event = null;
    for (let i = 0; i < 60 * 900 && event !== 'lost'; i++) event = meteor.step(s, 1 / 60, random);
    expect(event).toBe('lost');
  });
});

describe('cannon merge', () => {
  it('joins equal cannons, swaps different ones and makes each one dearer', () => {
    const s = cannon.create();
    expect(cannon.buy(s) && cannon.buy(s)).toBe(true);
    expect(s.gold).toBe(cannon.START_GOLD - 43);
    expect(cannon.drag(s, 0, 1)).toBe('join');
    expect(s.slots.slice(0, 2)).toEqual([0, 2]);
    s.slots[0] = 1;
    expect(cannon.drag(s, 0, 1)).toBe('move');
    expect(s.slots.slice(0, 2)).toEqual([2, 1]);
    // Joining is worth more than two single cannons.
    expect(cannon.damage(2)).toBeGreaterThan(2 * cannon.damage(1));
  });
  it('costs lives when foes get through, five for a boss', () => {
    const s = cannon.create();
    s.foes = [{ far: cannon.LENGTH - 0.1, hp: 1, full: 1, speed: 60, kind: 'boss' }];
    expect(cannon.step(s, 0.1)).toBe('leak');
    expect(s.lives).toBe(cannon.LIVES - 5);
  });
  it('lets every place reach the road', () => {
    for (let slot = 0; slot < 12; slot++) {
      const [x, y] = cannon.middle(slot);
      let near = Infinity;
      for (let far = 30; far < cannon.LENGTH; far += 5) near = Math.min(near, Math.hypot(cannon.along(far)[0] - x, cannon.along(far)[1] - y));
      expect(near).toBeLessThan(cannon.RANGE);
    }
  });
});

describe('honey hive', () => {
  it('raises prices, doubles at 25 and counts half the income while away', () => {
    const s = hive.create(0);
    expect(hive.buy(s, 0)).toBe(false);
    hive.gain(s, 15);
    expect(hive.buy(s, 0)).toBe(true);
    expect(hive.priceOf(s, 0)).toBe(18);
    expect(hive.factor(24)).toBe(1);
    expect(hive.factor(25)).toBe(2);
    s.owned[0] = 10;
    expect(hive.away(s, 3600_000)).toBeCloseTo(hive.income(s) * 1800);
    s.at = 0;
    expect(hive.away(s, 100 * 3600_000)).toBeCloseTo(hive.income(s) * 4 * 3600);
  });
  it('needs three times as much honey for each further level', () => {
    const s = hive.create(0);
    expect(hive.levelOf(s)).toBe(1);
    hive.gain(s, 150);
    expect(hive.levelOf(s)).toBe(3);
    expect(hive.need(6) / hive.need(5)).toBe(3);
  });
});

describe('pocket farm', () => {
  it('plants, grows, harvests, sells and closes the season', () => {
    const random = seeded(3);
    const s = farm.create(random);
    expect(new Set(s.orders.map((order) => order.crop)).size).toBe(3);
    expect(farm.plant(s, 0, 'radish')).toBe(true);
    expect(farm.harvest(s, 0)).toBeNull();
    farm.step(s, 6);
    expect(farm.harvest(s, 0)).toBe('radish');
    s.barn.radish = 10;
    const at = s.orders.findIndex((order) => order.crop === 'radish');
    const { count, pay } = s.orders[at];
    const before = s.coins;
    expect(farm.deliver(s, at, random)).toBe(true);
    expect(s.coins).toBe(before + pay);
    expect(pay).toBe(Math.round(count * 5 * farm.ORDER_BONUS));
    const all = s.coins + farm.barnValue(s);
    expect(farm.step(s, farm.SEASON)).toBe(true);
    expect(s.coins).toBe(all);
  });
  it('sells fields one by one at a rising price', () => {
    const s = farm.create(seeded(1));
    s.coins = 1000;
    expect(farm.plant(s, farm.START_FIELDS, 'radish')).toBe(false);
    expect(farm.fieldPrice(s)).toBe(15);
    while (farm.openField(s));
    expect(s.open).toBe(farm.FIELDS);
  });
});

describe('burger counter', () => {
  const guest = (order: burger.Layer[], patience: number): burger.Guest => ({ order, patience, full: 20, look: 0, happy: 0 });
  it('serves the matching guest with the least patience and punishes a wrong burger', () => {
    const s = burger.create();
    s.seats = [guest(['patty', 'cheese'], 15), guest(['patty', 'cheese'], 10), null];
    burger.add(s, 'patty');
    burger.add(s, 'cheese');
    expect(burger.serve(s)).toEqual({ seat: 1, pay: 20 });
    burger.add(s, 'cheese');
    expect(burger.serve(s)).toBeNull();
    expect(s.seats[0]!.patience).toBe(12);
  });
  it('ends after three guests have left', () => {
    const s = burger.create();
    const random = seeded(5);
    let event: burger.Event = null;
    for (let i = 0; i < 60 * 300 && event !== 'lost'; i++) event = burger.step(s, 1 / 60, random);
    expect(event).toBe('lost');
  });
  it('only orders ingredients that are on the counter', () => {
    const random = seeded(8);
    for (let served = 0; served < 60; served++) {
      const order = burger.orderFor(served, random);
      expect(order).toContain('patty');
      expect(order.length).toBeLessThanOrEqual(burger.MAX_LAYERS);
      expect(order.every((layer) => burger.LAYERS.indexOf(layer) < burger.known(served))).toBe(true);
    }
  });
});

describe('spider solitaire', () => {
  it('deals 54 cards on ten columns and keeps 50 for five more rows', () => {
    const table = spider.deal(4, seeded(1));
    expect(table.columns.map((c) => c.cards.length)).toEqual([6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
    expect(table.stock).toHaveLength(50);
    expect(spider.isTable(table)).toBe(true);
    for (const suits of [1, 2, 4] as const) expect(new Set([...Array(104).keys()].map((c) => spider.suit(c, suits))).size).toBe(suits);
  });
  it('moves only runs of one suit, and takes away a finished run', () => {
    const run = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    const table: spider.Table = { suits: 4, stock: [], done: [], columns: Array.from({ length: 10 }, () => ({ cards: [], hidden: 0 })) };
    table.columns[0] = { cards: [40, ...run], hidden: 1 };
    table.columns[1] = { cards: [0], hidden: 0 };
    table.columns[2] = { cards: [20, 13 + 6], hidden: 0 };
    table.columns[3] = { cards: [59, 71, 57], hidden: 0 };
    expect(spider.pickUp(table, 20)!.run).toHaveLength(2);
    expect(spider.pickUp(table, 59)).toBeNull();
    expect(spider.dealRow(table)).toBe(false);
    expect(spider.move(table, 0, 0)).toBe(true);
    expect(table.done).toEqual([12]);
    expect(table.columns[0]).toEqual({ cards: [40], hidden: 0 });
  });
  it('is won by following the hints in some one-suit deals', () => {
    let won = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const table = spider.deal(1, seeded(seed));
      for (let i = 0; i < 700 && !spider.isWon(table); i++) {
        const tip = spider.hint(table);
        if (tip ? !spider.move(table, tip.card, tip.to) : !spider.dealRow(table)) break;
      }
      if (spider.isWon(table)) won++;
    }
    expect(won).toBeGreaterThan(3);
  });
});

describe('mahjong solitaire', () => {
  const sizes = { easy: 68, medium: 102, hard: 120 };
  it.each(['easy', 'medium', 'hard'] as const)('deals %s boards with a partner for every tile', (level) => {
    for (let seed = 1; seed <= 15; seed++) {
      const tiles = mahjong.create(level, seeded(seed));
      expect(tiles).toHaveLength(sizes[level]);
      const kinds = new Map<number, number>();
      for (const tile of tiles) kinds.set(tile.kind, (kinds.get(tile.kind) ?? 0) + 1);
      expect([...kinds.values()].every((n) => n % 2 === 0)).toBe(true);
      expect(mahjong.pairOf(tiles)).not.toBeNull();
    }
  });
  it('rests every raised tile on tiles below', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const all = mahjong.places(level);
      for (const tile of all.filter((o) => o.z)) {
        const under = all.filter((o) => o.z === tile.z - 1 && Math.abs(o.x - tile.x) < 2 && Math.abs(o.y - tile.y) < 2);
        const area = under.reduce((sum, o) => sum + (2 - Math.abs(o.x - tile.x)) * (2 - Math.abs(o.y - tile.y)), 0);
        expect(area).toBe(4);
      }
    }
  });
  it('can always be finished with shuffles, even with two tiles on top of each other', () => {
    const random = seeded(6);
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const tiles = mahjong.create(level, random);
      while (mahjong.alive(tiles).length) {
        let pair = mahjong.pairOf(tiles);
        if (!pair) {
          mahjong.reshuffle(tiles, level, random);
          pair = mahjong.pairOf(tiles);
        }
        expect(pair).not.toBeNull();
        mahjong.take(tiles, ...pair!);
      }
    }
    const tower: mahjong.Tile[] = [{ x: 0, y: 0, z: 0, kind: 3, gone: false }, { x: 0, y: 0, z: 1, kind: 3, gone: false }];
    expect(mahjong.pairOf(tower)).toBeNull();
    mahjong.reshuffle(tower, 'easy', random);
    expect(mahjong.pairOf(tower)).not.toBeNull();
  });
});

describe('checkers', () => {
  const empty = () => Array<checkers.Piece>(64).fill(0);
  it('starts with twelve men a side and seven moves', () => {
    const board = checkers.opening();
    expect([checkers.count(board, 1), checkers.count(board, 2)]).toEqual([12, 12]);
    expect(checkers.movesFor(board, 1)).toHaveLength(7);
  });
  it('has to capture, and jumps on until nothing is left to take', () => {
    const board = empty();
    board[56 + 0 - 8 * 2 + 1] = 1; // 41
    board[34] = 2;
    board[20] = 2;
    board[63 - 8] = 1;
    const moves = checkers.movesFor(board, 1);
    expect(moves).toEqual([{ path: [41, 27, 13], taken: [34, 20] }]);
    expect(checkers.count(checkers.apply(board, moves[0]), 2)).toBe(0);
  });
  it('crowns a man on the far row, and only kings go back', () => {
    const board = empty();
    board[9] = 1;
    const next = checkers.apply(board, { path: [9, 0], taken: [] });
    expect(next[0]).toBe(3);
    expect(checkers.movesFor(next, 1)).toHaveLength(1);
    expect(checkers.movesFor(board, 1).every((move) => move.path[1] < 9)).toBe(true);
  });
  it('plays better on harder levels', () => {
    const random = seeded(12);
    // The easy level, turned around, plays the other side.
    const flip = (board: checkers.Piece[]) => [...board].reverse().map((p) => [0, 2, 1, 4, 3][p] as checkers.Piece);
    let wins = 0;
    for (let game = 0; game < 6; game++) {
      let board = checkers.opening();
      for (let i = 0; i < 150; i++) {
        if (!checkers.movesFor(board, 1).length) {
          wins++;
          break;
        }
        board = flip(checkers.apply(flip(board), checkers.chooseMove(flip(board), 'easy', random)));
        if (!checkers.movesFor(board, 2).length) break;
        board = checkers.apply(board, checkers.chooseMove(board, 'hard', random));
      }
    }
    expect(wins).toBeGreaterThanOrEqual(5);
  }, 60_000);
});
