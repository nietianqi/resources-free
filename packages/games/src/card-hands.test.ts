import { seeded } from '@gp/game-sdk';
import { expect, it } from 'vitest';
import type { HandGame, Hands } from './cards/hands.ts';
import * as eights from './crazy-eights/logic.ts';
import * as gin from './gin-rummy/logic.ts';
import * as fish from './go-fish/logic.ts';
import * as hearts from './hearts/logic.ts';
import * as squares from './poker-squares/logic.ts';
import * as president from './president/logic.ts';
import * as spades from './spades/logic.ts';

/** Plays a whole game with a player who picks among the allowed taps at random. */
function run<S extends Hands>(game: HandGame<S, any>, seed: number, all: (s: S) => number[]) {
  const random = seeded(seed);
  const names = ['0', '1', '2', '3'];
  const words = game.words.en;
  const s = game.deal(random);
  for (let i = 0; i < 20000; i++) {
    const result = game.result(s, words, names);
    if (result) return { result, s, steps: i };
    const cards = all(s);
    expect(cards.length).toBe(52);
    expect(new Set(cards).size).toBe(52);
    if (!game.mine(s)) {
      game.think(s, random);
      continue;
    }
    const view = game.view(s, words, names);
    const taps: (number | string)[] = [...view.playable, ...(view.actions ?? []).filter((a) => !a.off).map((a) => a.id), ...view.middle.flatMap((m) => m.id ?? []), ...(view.ask ? ['seat1', 'seat2', 'seat3'] : [])];
    // The view never leaves the player without something to do.
    expect(taps.some((tap) => game.act(structuredClone(s), tap)), JSON.stringify(view)).toBe(true);
    for (const card of view.playable) expect(game.act(structuredClone(s), card), String(card)).toBe(true);
    for (let k = 0; k < 200 && !game.act(s, taps[Math.floor(random() * taps.length)]); k++);
  }
  throw new Error('The game does not end');
}
const flat = (s: Hands) => s.hands.flat();
it('crazy eights ends and keeps all cards', () => { for (let i = 1; i < 30; i++) expect(run(eights.game, i, (s) => [...flat(s), ...s.stock, ...s.pile]).result.score).toBeGreaterThanOrEqual(0); });
it('go fish ends with thirteen sets', () => { for (let i = 1; i < 30; i++) {
  const { s } = run(fish.game, i, (x) => [...flat(x), ...x.stock, ...x.books.flat().flatMap((r) => [r, r + 13, r + 26, r + 39])]);
  expect(s.books.flat().length).toBe(13);
} });
it('hearts gives 26 points a deal, or 78 when one player takes them all', () => { for (let i = 1; i < 12; i++) {
  const { s } = run(hearts.game, i, (x) => [...flat(x), ...x.trick.cards.map((c) => c.card), ...x.won.flat()]);
  expect(s.points.reduce((a, b) => a + b, 0) % 26).toBe(0);
  expect(Math.max(...s.points)).toBeGreaterThanOrEqual(hearts.END);
} });
it('spades: tricks, bids and bags', () => {
  for (let i = 1; i < 8; i++) {
    const random = seeded(i);
    const s = spades.game.deal(random);
    for (let k = 0; !spades.game.result(s, spades.game.words.en, []); k++) {
      expect(k).toBeLessThan(5000);
      if (!spades.game.mine(s)) spades.game.think(s, random);
      else if (s.bids[0] < 0) spades.game.act(s, `bid${spades.guess(s.hands[0])}`);
      else spades.game.act(s, spades.choose(s, 0));
      expect(s.taken.reduce((a, b) => a + b, 0) + s.hands.flat().length / 4 + s.trick.cards.length / 4).toBeCloseTo(13);
    }
  }
  expect(spades.settle(5, 7, 0)).toEqual({ points: 52, bags: 2 });
  expect(spades.settle(5, 4, 3)).toEqual({ points: -50, bags: 3 });
  expect(spades.settle(3, 5, 9)).toEqual({ points: -68, bags: 1 });
});
it('president gives everybody a place', () => { for (let i = 1; i < 30; i++) {
  const random = seeded(i);
  const s = president.game.deal(random);
  for (let k = 0; !president.game.result(s, president.game.words.en, []); k++) {
    expect(k).toBeLessThan(2000);
    if (!president.game.mine(s)) president.game.think(s, random);
    else {
      const [pick] = president.options(s, 0);
      if (pick) expect(president.lay(s, pick)).toBe(true);
      else expect(president.game.act(s, 'pass')).toBe(true);
    }
  }
  expect([...s.out].sort()).toEqual([0, 1, 2, 3]);
} });
it('gin rummy finds the best melds and lays cards off', () => {
  expect(gin.best([0, 1, 2, 3, 16, 29, 42]).points).toBe(0);
  expect(gin.best([4, 17, 30, 5, 6, 12]).points).toBe(20);
  expect(gin.layOff([3, 13, 25], [[0, 1, 2]])).toBe(11);
  for (let i = 1; i < 6; i++) {
    const random = seeded(i);
    const s = gin.game.deal(random);
    for (let k = 0; !gin.game.result(s, gin.game.words.en, ['a', 'b']); k++) {
      expect(k).toBeLessThan(5000);
      if (!gin.game.mine(s)) gin.game.think(s, random);
      else if (gin.game.act(s, 'next') || gin.game.act(s, 'knock') || gin.game.act(s, 'stock')) continue;
      else gin.game.act(s, gin.throwAway(s.hands[0], s.taken));
    }
  }
});
it('poker squares names every hand', () => {
  const names: [number[], squares.Hand][] = [[[0, 9, 10, 11, 12], 'royal'], [[1, 2, 3, 4, 5], 'straightFlush'], [[1, 14, 27, 40, 5], 'four'], [[1, 14, 27, 5, 18], 'full'], [[0, 2, 4, 6, 8], 'flush'], [[0, 14, 2, 3, 4], 'straight'], [[1, 14, 27, 5, 6], 'three'], [[1, 14, 5, 18, 9], 'twoPairs'], [[1, 14, 5, 7, 9], 'pair'], [[1, 16, 5, 7, 9], 'none']];
  for (const [cards, name] of names) expect(squares.handOf(cards)).toBe(name);
  expect(squares.LINES.length).toBe(10);
});
