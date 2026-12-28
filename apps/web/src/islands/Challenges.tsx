import { useEffect, useState } from 'react';
import { localDate } from '@gp/game-sdk/daily';
import { path, type Lang } from '../i18n/config.ts';
import type { UI } from '../i18n/ui.ts';
import { goalsFor, goalText, GROUPS, streakOn, type Goal, type Progress } from '../lib/challenges.ts';
import { loadGoals } from '../lib/db.ts';

interface Props {
  lang: Lang;
  titles: Record<string, string>;
  t: Pick<UI, 'goalScore' | 'goalAtMost' | 'goalWin' | 'goalFinish' | 'goalAction' | 'goalThinking' | 'goalRelaxed' | 'streakDays' | 'goalsTotal' | 'allDone'>;
}

/** Today's three goals. The date is known only in the browser, so the server leaves room for them. */
export default function Challenges({ lang, titles, t }: Props) {
  const [day, setDay] = useState<{ date: string; goals: Goal[]; progress: Progress } | null>(null);
  useEffect(() => {
    const load = async () => {
      const date = localDate();
      const progress = await loadGoals(date);
      setDay({ date, goals: goalsFor(date), progress });
    };
    void load();
    // Coming back from a game, or after midnight.
    const again = () => { if (!document.hidden) void load(); };
    addEventListener('pageshow', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      removeEventListener('pageshow', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, []);
  const names = { action: t.goalAction, thinking: t.goalThinking, relaxed: t.goalRelaxed };
  const done = day?.progress.done ?? [];
  return (
    <div aria-busy={!day}>
      <ul className="grid gap-4 md:grid-cols-3">
        {GROUPS.map((group, i) => {
          const goal = day?.goals[i];
          const ready = !!goal && done.includes(goal.slug);
          return (
            <li key={group} className="min-h-28 md:min-h-80">
              {goal && (
                <a data-done={ready} href={path(lang, `games/${goal.slug}/`)} className={`flex h-full items-center gap-4 overflow-hidden rounded-2xl border-2 bg-surface p-3 hover:border-link md:flex-col md:items-stretch md:p-0 ${ready ? 'border-link' : 'border-line'}`}>
                  <img className="w-28 shrink-0 rounded-lg md:w-full md:rounded-none" src={`/covers/${goal.slug}.svg`} alt="" width={640} height={400} />
                  <span className="flex min-w-0 flex-1 items-start gap-3 md:px-4 md:pb-4">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-soft">{names[group]}</span>
                      <strong className="block font-display text-xl leading-tight">{titles[goal.slug]}</strong>
                      <span className="mt-1 block">{goalText(goal, t, lang)}</span>
                    </span>
                    <span role="img" aria-label={ready ? '✓' : '–'} className={`grid size-8 shrink-0 place-items-center rounded-full border-2 text-lg ${ready ? 'border-link bg-link text-page' : 'border-line'}`}>{ready ? '✓' : ''}</span>
                  </span>
                </a>
              )}
            </li>
          );
        })}
      </ul>
      <dl className="mt-5 flex flex-wrap items-baseline gap-x-8 gap-y-2">
        {[[t.streakDays, day ? streakOn(day.progress, day.date) : 0], [t.goalsTotal, day?.progress.total ?? 0]].map(([label, value]) => (
          <div key={label} className="flex items-baseline gap-2"><dt className="text-soft">{label}</dt><dd className="font-display text-2xl tabular-nums">{value}</dd></div>
        ))}
      </dl>
      <p role="status" className="mt-2 min-h-6 text-link">{done.length === GROUPS.length ? t.allDone : ''}</p>
    </div>
  );
}
