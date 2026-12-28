import { Dexie, type EntityTable, type Table } from 'dexie';
import { complete, progressOn, type Progress } from './challenges.ts';

export interface Favorite { slug: string; addedAt: number }
export interface History { slug: string; plays: number; lastPlayed: number }
export interface Best { slug: string; mode: string; score: number; at: number }
export interface Save { slug: string; data: unknown; at: number }

class PlayerDb extends Dexie {
  favorites!: EntityTable<Favorite, 'slug'>;
  history!: EntityTable<History, 'slug'>;
  bests!: Table<Best, [string, string]>;
  saves!: EntityTable<Save, 'slug'>;

  constructor() {
    super('player');
    this.version(1).stores({
      favorites: 'slug, addedAt',
      history: 'slug, lastPlayed',
      bests: '[slug+mode], slug',
      saves: 'slug',
    });
  }
}

export const db = new PlayerDb();

/** Storage can be blocked, for example in private windows. The site must keep working without it. */
export async function attempt<T>(work: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await work();
  } catch {
    return fallback;
  }
}

export const isFavorite = (slug: string) => attempt(async () => (await db.favorites.get(slug)) !== undefined, false);

export const setFavorite = (slug: string, on: boolean) =>
  attempt(async () => {
    if (on) await db.favorites.put({ slug, addedAt: Date.now() });
    else await db.favorites.delete(slug);
    return true;
  }, false);

export const recordPlay = (slug: string) =>
  attempt(() => db.transaction('rw', db.history, async () => {
    const plays = (await db.history.get(slug))?.plays ?? 0;
    await db.history.put({ slug, plays: plays + 1, lastPlayed: Date.now() });
  }), undefined);

export const recentPlays = (count = 200) =>
  attempt(() => db.history.orderBy('lastPlayed').reverse().limit(count).toArray(), [] as History[]);

export const loadBests = (slug: string) =>
  attempt(async () => Object.fromEntries((await db.bests.where({ slug }).toArray()).map((b) => [b.mode, b.score])), {} as Record<string, number>);

export const recordScore = (slug: string, mode: string, score: number, order: 'high' | 'low') =>
  attempt(() => db.transaction('rw', db.bests, async () => {
    const old = await db.bests.get([slug, mode]);
    if (old && (order === 'high' ? old.score >= score : old.score <= score)) return;
    await db.bests.put({ slug, mode, score, at: Date.now() });
  }), undefined);

export const loadSave = (slug: string) => attempt(async () => (await db.saves.get(slug))?.data ?? null, null as unknown);

export const writeSave = (slug: string, data: unknown) =>
  attempt(async () => {
    if (data === null) await db.saves.delete(slug);
    else await db.saves.put({ slug, data, at: Date.now() });
  }, undefined);

/** The goals of the day live next to the saved games, so backup and deletion include them. No game has this name. */
export const GOALS_ROW = '_goals';

/** Marks today's goal of a game as done and returns the new state. */
export const recordGoal = (slug: string, date: string) =>
  attempt(() => db.transaction('rw', db.saves, async () => {
    const next = complete(progressOn((await db.saves.get(GOALS_ROW))?.data ?? null, date), slug);
    await db.saves.put({ slug: GOALS_ROW, data: next, at: Date.now() });
    return next;
  }), null);

export const loadGoals = async (date: string): Promise<Progress> => progressOn(await loadSave(GOALS_ROW), date);

export const clearAll = () =>
  attempt(async () => {
    await db.transaction('rw', db.tables, async () => {
      await Promise.all(db.tables.map((table) => table.clear()));
    });
    return true;
  }, false);
