import { describe, expect, it } from 'vitest';
import { collection, collectionIds } from '../i18n/collections.ts';
import { langs } from '../i18n/config.ts';
import { better, readBackup } from './backup.ts';
import { games } from './games.ts';
import { surprise } from './random.ts';

describe('backup files', () => {
  const file = (rows: object) => JSON.stringify({ format: 'game-progress', version: 1, ...rows });
  it('rejects anything else', () => {
    for (const text of ['', 'null', '[]', '{}', '{"format":"other","version":1}', file({ version: 2 })]) expect(readBackup(text, new Set(['snake']))).toBeNull();
  });
  it('does not report an import when all records are malformed or unknown', () => {
    const known = new Set(['snake']);
    expect(readBackup(file({}), known)).toBeNull();
    expect(readBackup(file({ favorites: [{ slug: 'removed', addedAt: 1 }] }), known)).toBeNull();
    expect(readBackup(file({ favorites: [], history: [], saves: [], bests: [] }), known)).not.toBeNull();
  });
  it('keeps valid rows of known games only', () => {
    const at = 5;
    const backup = readBackup(file({
      favorites: [{ slug: 'snake', addedAt: at, extra: 1 }, { slug: 'gone', addedAt: at }, null, { slug: 'snake', addedAt: 'x' }],
      history: [{ slug: 'snake', plays: 2, lastPlayed: at }, { slug: 'snake', plays: -1, lastPlayed: at }],
      bests: [{ slug: 'snake', mode: 'classic', score: 7, at }, { slug: 'snake', mode: 'classic', score: null, at }],
      saves: 'broken',
    }), new Set(['snake']));
    expect(backup).toMatchObject({ favorites: [{ slug: 'snake', addedAt: at }], history: [{ plays: 2 }], bests: [{ score: 7 }], saves: [] });
    expect(backup!.favorites[0]).not.toHaveProperty('extra');
  });
  it('keeps the better score', () => {
    const [a, b] = [10, 20].map((score) => ({ slug: 'x', mode: 'easy', score, at: 1 }));
    expect([better(a, b, false).score, better(a, b, true).score, better(b, a, true).score]).toEqual([20, 10, 10]);
  });
});

it('surprises with games that are new to the player', () => {
  expect(surprise(['a', 'b', 'c'], ['a'], 'b', () => 0.9)).toBe('c');
  expect(surprise(['a', 'b'], ['a', 'b'], 'a', () => 0)).toBe('b');
  expect(surprise([], [], undefined)).toBeUndefined();
});

it('fills every collection in every language with published games that suit it', () => {
  for (const id of collectionIds)
    for (const lang of langs) {
      const { title, description, lead, name, games: picks } = collection(id, lang);
      expect([title, description, lead, name, ...picks.map((p) => p.reason)].every(Boolean), `${id}/${lang}`).toBe(true);
      expect(description.length, `${id}/${lang}`).toBeLessThanOrEqual(170);
      for (const { slug } of picks) {
        const game = games.find((g) => g.slug === slug);
        expect(game, slug).toBeDefined();
        if (id === 'one-thumb') expect(game!.input).toContain('touch');
        if (id === 'relaxing') expect(game!.scoreUnit).not.toBe('time');
      }
    }
});
