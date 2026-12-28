import { expect, it } from 'vitest';
import { gameSchema } from './schema.ts';
import game from './snake/game.json';

it('does not publish by default or let the scaffold copy go live', () => {
  expect(gameSchema.parse({ ...game, status: undefined }).status).toBe('draft');
  const i18n = { en: { ...game.i18n.en, tips: ['One useful tip.'] } };
  expect(gameSchema.safeParse({ ...game, i18n, status: 'draft' }).success).toBe(true);
  expect(gameSchema.safeParse({ ...game, i18n, status: 'published' }).success).toBe(false);
});

it('publishes third-party material only with a source and commercial rights', () => {
  const material = { kind: 'audio', name: 'Pop', author: 'Someone', url: 'https://example.org/pop', license: 'CC-BY-4.0', changes: 'none', commercial: true };
  const parse = (change: object, status = 'published') => gameSchema.safeParse({ ...game, status, materials: [{ ...material, ...change }] }).success;
  expect(parse({})).toBe(true);
  expect(parse({ commercial: false })).toBe(false);
  expect(parse({ commercial: false }, 'draft')).toBe(true);
  for (const key of ['author', 'url', 'license', 'changes']) expect(parse({ [key]: undefined }), key).toBe(false);
});

it('requires attribution, licence and HTTPS for third-party games', () => {
  const external = { type: 'external', url: 'https://games.example.org/', author: 'Studio', license: 'MIT' };
  expect(gameSchema.parse({ ...game, source: external }).source).toMatchObject({ sdk: false });
  for (const invalid of [{ author: ' ' }, { license: ' ' }, { url: 'http://example.org' },
    { url: 'broken' }, { url: 'https://user:pass@example.org/' }, { authorUrl: 'javascript:void(0)' }]) {
    expect(gameSchema.safeParse({ ...game, source: { ...external, ...invalid } }).success).toBe(false);
  }
});
