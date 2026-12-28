import { describe, expect, it } from 'vitest';
import { langs } from '../i18n/config.ts';
import { challenges } from '../i18n/challenges.ts';
import { ui } from '../i18n/ui.ts';
import { complete, emptyProgress, GOALS, goalsFor, goalText, GROUPS, progressOn, reached, streakOn } from './challenges.ts';
import { games } from './games.ts';

const dates = Array.from({ length: 400 }, (_, i) => new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10));

describe('daily challenges', () => {
  it('only asks for games that exist, each once, and for a result the game can give', () => {
    const all = GROUPS.flatMap((group) => GOALS[group]);
    expect(new Set(all.map((goal) => goal.slug)).size).toBe(all.length);
    for (const goal of all) {
      const game = games.find((g) => g.slug === goal.slug);
      expect(game, goal.slug).toBeDefined();
      if (goal.kind === 'score') expect([game!.scoreUnit, game!.scoreOrder], goal.slug).toEqual(['score', 'high']);
      if (goal.kind === 'atMost') expect(game!.scoreOrder, goal.slug).toBe('low');
    }
  });
  it('gives everyone the same three goals and never the same game two days running', () => {
    expect(goalsFor('2027-03-01')).toEqual(goalsFor('2027-03-01'));
    dates.forEach((date, i) => {
      const goals = goalsFor(date).map((goal) => goal.slug);
      expect(new Set(goals).size).toBe(3);
      if (i) for (const slug of goalsFor(dates[i - 1]).map((goal) => goal.slug)) expect(goals, date).not.toContain(slug);
    });
    for (const [i, group] of GROUPS.entries()) expect(new Set(dates.map((date) => goalsFor(date)[i].slug)).size).toBe(GOALS[group].length);
  });
  it('judges results', () => {
    const score = (n: number, mode = 'classic') => ({ type: 'score', mode, score: n }) as const;
    const over = (won: boolean, mode = 'easy') => ({ type: 'over', mode, won }) as const;
    expect([14, 15].map((n) => reached({ slug: 'snake', kind: 'score', n: 15 }, score(n)))).toEqual([false, true]);
    expect([32, 33].map((n) => reached({ slug: 'mini-golf', kind: 'atMost', n: 32 }, score(n)))).toEqual([true, false]);
    expect([over(true), over(false), over(true, 'two'), score(9)].map((r) => reached({ slug: 'chess', kind: 'win' }, r))).toEqual([true, false, false, false]);
  });
  it('counts a day after the third goal and starts again after a gap', () => {
    const finish = (p: ReturnType<typeof emptyProgress>, n: number) => goalsFor(p.date).slice(0, n).reduce((q, goal) => complete(q, goal.slug), p);
    const partly = finish(emptyProgress('2027-01-01'), 2);
    expect([partly.streak, partly.total]).toEqual([null, 2]);
    const first = finish(emptyProgress('2027-01-01'), 3);
    expect(complete(first, first.done[0])).toBe(first);
    const second = finish(progressOn(first, '2027-01-02'), 3);
    expect(second).toMatchObject({ total: 6, streak: { days: 2 } });
    expect(streakOn(progressOn(second, '2027-01-03'), '2027-01-03')).toBe(2);
    expect(streakOn(progressOn(second, '2027-01-04'), '2027-01-04')).toBe(0);
    expect(finish(progressOn(second, '2027-01-04'), 3).streak!.days).toBe(1);
  });
  it('survives broken saved data', () => {
    for (const bad of [null, 5, {}, { date: 1 }, { date: '2027-01-01', done: 'x', total: 1 }, { date: '2027-01-01', done: [], total: -1 }]) expect(progressOn(bad, '2027-01-01')).toEqual(emptyProgress('2027-01-01'));
    expect(progressOn({ date: '2027-01-01', done: ['nope'], total: 3, streak: { last: 'x', days: 2 } }, '2027-01-01')).toEqual({ date: '2027-01-01', done: [], streak: null, total: 3 });
  });
  it('has its page in every language', () => {
    for (const lang of langs) {
      expect(challenges[lang].sections).toHaveLength(challenges.en.sections.length);
      expect(challenges[lang].title.length, lang).toBeLessThanOrEqual(65);
      expect(challenges[lang].description.length, lang).toBeLessThanOrEqual(170);
      for (const goal of goalsFor('2027-01-01')) expect(goalText(goal, ui[lang], lang)).not.toContain('{');
    }
  });
});
