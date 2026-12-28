/**
 * Daily puzzles without a server. The puzzle depends only on game, calendar date and version,
 * so everyone gets the same one. The day is the player's own calendar day: a new puzzle starts at local midnight.
 */
export function localDate(now = new Date()): string {
  const pad = (n: number, size = 2) => String(n).padStart(size, '0');
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** FNV-1a. Raise the version whenever a change to the generator would change published puzzles. */
export function dailySeed(slug: string, date: string, version: number): number {
  let hash = 0x811c9dc5;
  for (const char of `${slug}|${date}|${version}`) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193);
  return hash >>> 0;
}

export interface DayStreak { last: string; days: number }

/** Counts finished days in a row. An earlier date (after travel or a clock change) leaves the streak alone. */
export function nextStreak(old: DayStreak | null, date: string): DayStreak {
  if (!old) return { last: date, days: 1 };
  const gap = Math.round((Date.parse(date) - Date.parse(old.last)) / 86_400_000);
  if (gap <= 0) return old;
  return { last: date, days: gap === 1 ? old.days + 1 : 1 };
}
