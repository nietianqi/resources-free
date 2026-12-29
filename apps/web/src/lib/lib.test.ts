import { existsSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { allGames } from '@gp/games/catalog';
import { langs, path, toLang } from '../i18n/config.ts';
import { categoryText, fill, ui } from '../i18n/ui.ts';
import type { Card } from './card.ts';
import { changed, indexed, mixed, newest, paged, textOf, toCard, translated, usedCategories } from './games.ts';
import { forPlayer, related } from './recommend.ts';
import { createSearch } from './search.ts';

const published = allGames.filter((game) => game.status === 'published');

const card = (slug: string, category: Card['category'], tags: string[], rank: number): Card =>
  ({ slug, title: slug, en: slug, tagline: '', category, tags, rank, input: ['touch'], scoreOrder: 'high', scoreUnit: 'score', added: '2026-01-01' });

describe('catalog', () => {
  it('has unique ranks and supported language keys', () => {
    expect(new Set(published.map((g) => g.rank)).size).toBe(published.length);
    for (const game of published) for (const lang of Object.keys(game.i18n)) expect(langs).toContain(lang);
  });
  it('uses English for missing languages without advertising them as translated', () => {
    const game = { ...published[0], i18n: { en: published[0].i18n.en } };
    expect(textOf(game, 'ja')).toBe(game.i18n.en);
    expect(translated(game)).toEqual(['en']);
    expect(indexed(game)).toEqual(['en']);
  });
  it('lists a language only when its text says so', () => {
    const { en, ja } = published[0].i18n;
    expect(indexed({ ...published[0], i18n: { en: { ...en, index: false }, ja } })).toEqual(['ja']);
    expect(changed({ ...published[0], updated: '2027-01-05' })).toBe('2027-01-05');
  });
  it('has screenshots in one size, each with a caption', async () => {
    for (const game of published)
      for (const n of [1, 2]) {
        const file = new URL(`../../../../packages/games/src/${game.slug}/shot-${n}.webp`, import.meta.url);
        expect(existsSync(file), `${game.slug} ${n}`).toBe(n <= game.i18n.en.shots.length);
        if (existsSync(file)) expect(await sharp(readFileSync(file)).metadata(), game.slug).toMatchObject({ width: 960, height: 600, format: 'webp' });
      }
  });
  it('keeps every translation as complete as the English text', () => {
    for (const { slug, i18n } of published)
      for (const [lang, text] of Object.entries(i18n)) {
        expect(text.howTo, `${slug}/${lang}`).toHaveLength(i18n.en.howTo.length);
        expect(text.tips, `${slug}/${lang}`).toHaveLength(i18n.en.tips.length);
        for (const key of ['facts', 'stuck', 'shots'] as const) expect(text[key]?.length, `${slug}/${lang}/${key}`).toBe(i18n.en[key]?.length);
        expect(text.guide?.kind, `${slug}/${lang}`).toBe(i18n.en.guide?.kind);
        expect(text.guide?.steps.map((step) => step.board), `${slug}/${lang}`).toEqual(i18n.en.guide?.steps.map((step) => step.board));
      }
  });
});

describe('new games', () => {
  it('puts the latest first and mixes the categories', () => {
    expect(newest[0].added).toBe([...allGames].map((game) => game.added).sort().at(-1));
    const row = mixed(newest, 10, 3);
    expect(row).toHaveLength(10);
    for (const { category } of row) expect(row.filter((game) => game.category === category).length).toBeLessThanOrEqual(3);
  });
});

describe('i18n', () => {
  it('builds paths', () => {
    expect(path('en')).toBe('/');
    expect(path('ja', 'games/')).toBe('/ja/games/');
    expect(toLang('xx')).toBe('en');
  });
  it('keeps placeholders in every language', () => {
    const marks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const lang of langs)
      for (const key of Object.keys(ui.en) as (keyof typeof ui.en)[]) expect(marks(ui[lang][key]), `${lang}.${key}`).toEqual(marks(ui.en[key]));
    expect(fill('{n} of {m}', { n: 1, m: 2 })).toBe('1 of 2');
  });
  it('names every used category', () => {
    for (const lang of langs) for (const c of usedCategories) expect(categoryText[lang][c].name).toBeTruthy();
  });
});

it('splits lists into pages', () => {
  expect(paged([1, 2, 3, 4, 5], 2).map((p) => p.items)).toEqual([[1, 2], [3, 4], [5]]);
  expect(paged([], 2)).toHaveLength(1);
});

describe('recommendations', () => {
  const pool = [card('a', 'logic', ['numbers', 'rare'], 4), card('b', 'arcade', ['numbers'], 1), card('c', 'logic', ['rare'], 9), card('d', 'arcade', ['jump'], 2)];
  it('puts similar games first and never the game itself', () => {
    expect(related(pool[0], pool, 3).map((g) => g.slug)).toEqual(['c', 'b', 'd']);
  });
  it('follows recent interest and skips played games', () => {
    const now = Date.now();
    const picks = forPlayer([{ slug: 'd', plays: 9, lastPlayed: now }, { slug: 'a', plays: 1, lastPlayed: now - 90 * 86_400_000 }], pool, 4, now);
    expect(picks.map((g) => g.slug)).toEqual(['b', 'c']);
  });
});

describe('search', () => {
  it.each([['zh', '数独', 'sudoku'], ['en', 'sudko', 'sudoku'], ['es', 'lineas', 'untangle'], ['ja', 'snake', 'snake'], ['pt', 'memoria', 'memory-match']] as const)(
    '%s: %s finds %s', (lang, query, slug) => {
      const search = createSearch(published.map((g) => toCard(g, lang)));
      expect(search(query).slice(0, 3).map((g) => g.slug)).toContain(slug);
    });
  it.each([['zh', '塔防', 'crystal-defense'], ['ja', 'ナンプレ', 'sudoku'], ['en', 'coffee shop', 'corner-cafe'], ['pt', 'cobrinha', 'snake'], ['es', 'buscaminas', 'minesweeper'], ['zh', '２０４８', 'number-merge-2048']] as const)(
    'finds local names and categories in %s: %s', (lang, query, slug) => {
      const search = createSearch(published.map((game) => toCard(game, lang)));
      expect(search(query)[0].slug).toBe(slug);
    });
  it('scales to a thousand games', () => {
    const many = Array.from({ length: 1000 }, (_, i) => card(`game-${i}`, 'arcade', ['tag'], i));
    const search = createSearch(many);
    const started = performance.now();
    expect(search('game-777')[0].slug).toBe('game-777');
    expect(performance.now() - started).toBeLessThan(200);
  });
});
