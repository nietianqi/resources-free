import { dailySeed, nextStreak, type DayStreak } from '@gp/game-sdk/daily';
import type { UI } from '../i18n/ui.ts';

/** Three goals a day, one from each group, worked out from the date. Nothing is loaded from a server. */
export type Goal =
  | { slug: string; kind: 'score' | 'atMost'; n: number }
  | { slug: string; kind: 'win' }
  | { slug: string; kind: 'finish' };
export type Group = 'action' | 'thinking' | 'relaxed';
const score = (slug: string, n: number): Goal => ({ slug, kind: 'score', n });
const win = (slug: string): Goal => ({ slug, kind: 'win' });
const finish = (slug: string): Goal => ({ slug, kind: 'finish' });

export const GOALS: Record<Group, Goal[]> = {
  action: [
    score('snake', 15), score('brick-breaker', 400), score('canyon-runner', 300), score('bubble-pop', 800), score('star-patrol', 400),
    score('highway-dash', 800), score('sky-stack', 15), score('river-road', 25), score('coast-road', 2500), score('bumpy-hills', 250),
    score('burger-counter', 80), score('cannon-merge', 300), score('meteor-shield', 1000), win('air-hockey'), { slug: 'mini-golf', kind: 'atMost', n: 32 },
    score('mole-garden', 250), score('lantern-maze', 1000),
  ],
  thinking: [
    finish('sudoku'), win('minesweeper'), win('gomoku'), win('reversi'), win('four-in-a-row'), win('checkers'), win('chess'),
    finish('picture-logic'), finish('fifteen-puzzle'), win('code-breaker'), win('sea-battle'), finish('freecell'), finish('crate-keeper'),
    win('mancala'), win('dots-and-boxes'), finish('peg-solitaire'),
  ],
  relaxed: [
    score('number-merge-2048', 1500), win('gem-match'), finish('memory-match'), win('triple-tiles'), finish('color-pour'),
    finish('mahjong-solitaire'), score('block-fit', 200), finish('word-search'), win('tic-tac-toe'),
    finish('pipe-garden'), finish('color-flood'),
  ],
};
export const GROUPS = Object.keys(GOALS) as Group[];

/** Every goal of a group comes up once before any of them returns. */
function order(group: Group, round: number): Goal[] {
  const key = (goal: Goal) => dailySeed(goal.slug, `${group}:${round}`, 1);
  return [...GOALS[group]].sort((a, b) => key(a) - key(b));
}
export function goalsFor(date: string): Goal[] {
  const day = Math.round(Date.parse(date) / 86_400_000);
  return GROUPS.map((group) => {
    const size = GOALS[group].length;
    const round = Math.floor(day / size);
    const list = order(group, round);
    // A new round must not begin with yesterday's game.
    if (list[0].slug === order(group, round - 1).at(-1)!.slug) [list[0], list[1]] = [list[1], list[0]];
    return list[day % size];
  });
}

export interface Progress { date: string; done: string[]; streak: DayStreak | null; total: number }
export const emptyProgress = (date: string): Progress => ({ date, done: [], streak: null, total: 0 });

/** Reads a saved state, which may come from a backup file. The list of finished goals starts anew each day. */
export function progressOn(value: unknown, date: string): Progress {
  const saved = value as Partial<Progress> | null;
  const count = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
  if (!saved || typeof saved !== 'object' || typeof saved.date !== 'string' || !Array.isArray(saved.done) || !count(saved.total)) return emptyProgress(date);
  const today = goalsFor(date).map((goal) => goal.slug);
  const { streak } = saved;
  return {
    date,
    done: saved.date === date ? today.filter((slug) => saved.done!.includes(slug)) : [],
    streak: streak && typeof streak.last === 'string' && !Number.isNaN(Date.parse(streak.last)) && count(streak.days) ? { last: streak.last, days: streak.days } : null,
    total: saved.total,
  };
}
/** The streak that still counts: it ended yesterday or today. */
export const streakOn = ({ streak }: Progress, date: string): number =>
  streak && Date.parse(date) - Date.parse(streak.last) <= 86_400_000 ? streak.days : 0;

export type Result = { type: 'score'; mode: string; score: number } | { type: 'over'; mode: string; won: boolean };
export function reached(goal: Goal, result: Result): boolean {
  // Two people sharing a screen do not play against the computer.
  if (result.mode === 'two') return false;
  if (goal.kind === 'score') return result.type === 'score' && result.score >= goal.n;
  if (goal.kind === 'atMost') return result.type === 'score' && result.score <= goal.n;
  return result.type === 'over' && result.won;
}
/** Marks a goal as done. The third one completes the day. */
export function complete(progress: Progress, slug: string): Progress {
  if (progress.done.includes(slug)) return progress;
  const done = [...progress.done, slug];
  const all = done.length === GROUPS.length;
  return { ...progress, done, total: progress.total + 1, streak: all ? nextStreak(progress.streak, progress.date) : progress.streak };
}

type Words = Pick<UI, 'goalScore' | 'goalAtMost' | 'goalWin' | 'goalFinish'>;
export const goalText = (goal: Goal, t: Words, lang: string): string =>
  goal.kind === 'win' ? t.goalWin : goal.kind === 'finish' ? t.goalFinish
    : (goal.kind === 'score' ? t.goalScore : t.goalAtMost).replace('{n}', new Intl.NumberFormat(lang).format(goal.n));
