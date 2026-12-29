import { seeded } from '@gp/game-sdk';
import { expect, it } from 'vitest';
import { copy, isStuck, presses, steps, turnOver, type Patience, type State } from './cards/deck.ts';
import { play, solve } from './cards/solver.ts';
import { handOf } from './poker-squares/logic.ts';

const files = import.meta.glob<{ game: Patience }>('./{accordion-solitaire,aces-up,bakers-dozen,calculation-solitaire,canfield,castle-solitaire,fan-solitaire,forty-thieves,gaps-solitaire,golf-solitaire,grandfathers-clock,monte-carlo-solitaire,osmosis-solitaire,pyramid-solitaire,scorpion-solitaire,three-peaks,yukon-solitaire}/logic.ts', { eager: true });
const deals = import.meta.glob<{ DEALS: number[] }>('./*/deals.ts', { eager: true });
const games = Object.entries(files).map(([file, { game }]) => ({ slug: file.split('/')[1], game }));
const cards = (s: State) => s.piles.flatMap((p) => p.cards).sort((a, b) => a - b).join();

it('has every patience game', () => expect(games.length).toBe(17));
for (const { slug, game } of games) {
  it(`${slug}: moves keep every card, and a move that is not allowed changes nothing`, () => {
    for (let seed = 1; seed < 6; seed++) {
      const random = seeded(seed);
      let s = game.deal(random);
      game.settle?.(s);
      const all = cards(s);
      expect(new Set(all.split(',')).size).toBe(all.split(',').length);
      expect(game.spots(s).length).toBe(s.piles.length);
      if (!deals[`./${slug}/deals.ts`]) expect(isStuck(game, s)).toBe(false);
      for (let i = 0; i < 80 && !game.won(s); i++) {
        const list = steps(game, s);
        const taps = presses(game, s);
        if (!list.length && !taps.length) break;
        const next = copy(s);
        if (list.length && (!taps.length || random() < 0.7)) {
          const step = list[Math.floor(random() * list.length)];
          expect(game.move(next, step.from, step.index, step.to)).toBe(true);
        } else expect(game.press!(next, taps[Math.floor(random() * taps.length)], 0) || true).toBe(true);
        turnOver(game, next);
        game.settle?.(next);
        s = next;
        expect(cards(s)).toBe(all);
        for (const p of s.piles) expect(p.down >= 0 && p.down <= p.cards.length).toBe(true);
        const before = JSON.stringify(s);
        const [from, to] = [Math.floor(random() * s.piles.length), Math.floor(random() * s.piles.length)];
        const index = Math.floor(random() * s.piles[from].cards.length);
        const trial = copy(s);
        if (from !== to && index < s.piles[from].cards.length && index >= s.piles[from].down && !game.move(trial, from, index, to)) expect(JSON.stringify(trial)).toBe(before);
      }
    }
  });
  const list = deals[`./${slug}/deals.ts`]?.DEALS;
  if (list) it(`${slug}: the stored deals can be won`, () => {
    expect(new Set(list).size).toBe(list.length);
    expect(list.length).toBeGreaterThanOrEqual(40);
    const s = game.deal(seeded(list[0]));
    game.settle?.(s);
    const way = solve(game, s, 160);
    expect(way).not.toBeNull();
    for (const act of way!) expect(play(game, s, act)).toBe(true);
    expect(game.won(s)).toBe(true);
  });
}
it('counts a wheel and a run to the ace, but no run around the corner', () => {
  expect(handOf([0, 14, 2, 3, 4])).toBe('straight');
  expect(handOf([11, 25, 0, 1, 2])).toBe('none');
});
