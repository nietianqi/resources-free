import { expect, it } from 'vitest';
import { dailySeed, localDate, nextStreak } from './daily.ts';

it('uses the calendar day of the player, whatever the time zone', () => {
  // Built from local parts, so this holds wherever the test runs.
  expect(localDate(new Date(2027, 0, 1, 0, 0, 0))).toBe('2027-01-01');
  expect(localDate(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12-31');
  expect(localDate(new Date(2028, 1, 29, 12))).toBe('2028-02-29');
});

it('gives a stable seed for each game, date and version', () => {
  expect(dailySeed('sudoku', '2026-12-28', 1)).toBe(dailySeed('sudoku', '2026-12-28', 1));
  const seeds = [dailySeed('sudoku', '2026-12-28', 1), dailySeed('sudoku', '2026-12-29', 1), dailySeed('sudoku', '2026-12-28', 2), dailySeed('other', '2026-12-28', 1)];
  expect(new Set(seeds).size).toBe(4);
});

it('counts days in a row, across months, and ignores a date that goes back', () => {
  const first = nextStreak(null, '2026-12-31');
  expect(first).toEqual({ last: '2026-12-31', days: 1 });
  const second = nextStreak(first, '2027-01-01');
  expect(second).toEqual({ last: '2027-01-01', days: 2 });
  expect(nextStreak(second, '2027-01-01')).toBe(second);
  expect(nextStreak(second, '2026-12-31')).toBe(second);
  expect(nextStreak(second, '2027-01-03')).toEqual({ last: '2027-01-03', days: 1 });
});
