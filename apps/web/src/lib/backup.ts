import { db, type Best, type Favorite, type History, type Save } from './db.ts';

export interface Backup { format: 'game-progress'; version: 1; favorites: Favorite[]; history: History[]; bests: Best[]; saves: Save[] }

export async function createBackup(): Promise<Backup> {
  return db.transaction('r', db.tables, async (): Promise<Backup> => {
    const [favorites, history, bests, saves] = await Promise.all([db.favorites.toArray(), db.history.toArray(), db.bests.toArray(), db.saves.toArray()]);
    return { format: 'game-progress', version: 1, favorites, history, bests, saves };
  });
}

const isTime = (value: unknown): value is number => Number.isFinite(value) && (value as number) >= 0;

/** Reads a backup file. Rows that make no sense and games this site does not have are left out. Returns null for any other file. */
export function readBackup(text: string, known: Set<string>): Backup | null {
  let data: Partial<Backup> | null;
  try {
    data = JSON.parse(text) as Partial<Backup> | null;
  } catch {
    return null;
  }
  if (data?.format !== 'game-progress' || data.version !== 1) return null;
  const rows = <T extends { slug: string }>(list: T[] | undefined, valid: (row: T) => boolean): T[] =>
    (Array.isArray(list) ? list : []).filter((row) => row && known.has(row.slug) && valid(row));
  const backup: Backup = {
    format: 'game-progress',
    version: 1,
    favorites: rows(data.favorites, (r) => isTime(r.addedAt)).map(({ slug, addedAt }) => ({ slug, addedAt })),
    history: rows(data.history, (r) => Number.isInteger(r.plays) && r.plays > 0 && isTime(r.lastPlayed)).map(({ slug, plays, lastPlayed }) => ({ slug, plays, lastPlayed })),
    bests: rows(data.bests, (r) => typeof r.mode === 'string' && r.mode.length > 0 && r.mode.length <= 32 && isTime(r.score) && isTime(r.at)).map(({ slug, mode, score, at }) => ({ slug, mode, score, at })),
    saves: rows(data.saves, (r) => r.data != null && isTime(r.at)).map(({ slug, data: saved, at }) => ({ slug, data: saved, at })),
  };
  const lists = [data.favorites, data.history, data.bests, data.saves];
  const valid = backup.favorites.length + backup.history.length + backup.bests.length + backup.saves.length;
  return valid || lists.every((list) => Array.isArray(list) && !list.length) ? backup : null;
}

/** The better of two scores. In some games the lower number wins. */
export const better = (a: Best, b: Best, lowWins: boolean): Best => ((lowWins ? b.score < a.score : b.score > a.score) ? b : a);

/** Adds a backup to what is here. Nothing gets worse: the better score, the higher count and the newer saved game stay. */
export async function restoreBackup(backup: Backup, lowWins: (slug: string) => boolean): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const row of backup.favorites) if (!(await db.favorites.get(row.slug))) await db.favorites.put(row);
    for (const row of backup.history) {
      const old = await db.history.get(row.slug);
      await db.history.put(old ? { slug: row.slug, plays: Math.max(old.plays, row.plays), lastPlayed: Math.max(old.lastPlayed, row.lastPlayed) } : row);
    }
    for (const row of backup.bests) {
      const old = await db.bests.get([row.slug, row.mode]);
      await db.bests.put(old ? better(old, row, lowWins(row.slug)) : row);
    }
    for (const row of backup.saves) {
      const old = await db.saves.get(row.slug);
      if (!old || row.at > old.at) await db.saves.put(row);
    }
  });
}
