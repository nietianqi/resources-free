import { expect, it } from 'vitest';
import { indexProblems } from './indexing.ts';
import { gameSchema, type Game } from './schema.ts';
import snake from './snake/game.json';

const make = (slug: string, en: object): Game => ({ slug, ...gameSchema.parse({ ...snake, i18n: { en: { ...snake.i18n.en, ...en } } }) });

it('holds new games back from search engines until each language is complete', () => {
  const bare = { index: undefined, shots: undefined, facts: undefined, stuck: undefined };
  expect(make('new-game', bare).i18n.en.index).toBe(false);
  expect(indexProblems(make('new-game', bare), 0)).toEqual([]);
  expect(indexProblems(make('new-game', { ...bare, index: true }), 0)).toHaveLength(3);
  const full = { index: true, shots: ['The first screen'], facts: ['Rounds last ten turns.', 'You have three lives.'], stuck: [{ q: 'What now?', a: 'Turn left and then go straight on.' }] };
  expect(indexProblems(make('new-game', full), 1)).toEqual([]);
  expect(indexProblems(make('new-game', full), 2)).toHaveLength(1);
});
it('checks launch games against the same criteria', () => {
  expect(indexProblems(make('snake', { index: true, shots: [] }), 0)).toContain('snake/en: no screenshot');
});
