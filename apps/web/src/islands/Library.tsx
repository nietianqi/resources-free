import { useCallback, useEffect, useState } from 'react';
import GameCard from '../components/GameCard.tsx';
import { localDate } from '@gp/game-sdk/daily';
import { translator } from '@gp/game-sdk/strings';
import { path, type Lang } from '../i18n/config.ts';
import type { UI } from '../i18n/ui.ts';
import type { Card } from '../lib/card.ts';
import { createBackup, readBackup, restoreBackup } from '../lib/backup.ts';
import { attempt, clearAll, db, GOALS_ROW, recentPlays, type Best } from '../lib/db.ts';
import { loadCards } from '../lib/search.ts';

interface Props {
  lang: Lang;
  t: Pick<UI, 'bests' | 'noBests' | 'favorites' | 'recentlyPlayed' | 'noFavorites' | 'noRecent' | 'localNote' | 'clear' | 'clearConfirm' | 'cleared' | 'backup' | 'restore' | 'restored' | 'restoreFailed' | 'backupNote' | 'loadFailed' | 'retry'>;
}

export default function Library({ lang, t }: Props) {
  const [lists, setLists] = useState<{ favorites: Card[]; recent: Card[]; bests: { card: Card; record: Best }[] } | null>(null);
  const translate = translator(lang);
  const numbers = new Intl.NumberFormat(lang);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [cards, favorites, recent, records] = await Promise.all([
        loadCards(lang),
        attempt(() => db.favorites.orderBy('addedAt').reverse().toArray(), []),
        recentPlays(24),
        attempt(() => db.bests.toArray(), [] as Best[]),
      ]);
      const bySlug = new Map(cards.map((card) => [card.slug, card]));
      const resolve = (rows: { slug: string }[]) => rows.flatMap((row) => bySlug.get(row.slug) ?? []);
      const bests = records.sort((a, b) => b.at - a.at).flatMap((record) => {
        const card = bySlug.get(record.slug);
        return card ? [{ card, record }] : [];
      });
      setLists({ favorites: resolve(favorites), recent: resolve(recent), bests });
    } catch {
      setFailed(true);
    }
  }, [lang]);
  useEffect(() => void load(), [load]);

  const clear = async () => {
    if (!confirm(t.clearConfirm)) return;
    if (await clearAll()) {
      setMessage(t.cleared);
      await load();
    }
  };
  const save = async () => {
    const backup = await attempt(createBackup, null);
    if (!backup) return setMessage(t.loadFailed);
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `my-games-${localDate()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const restore = async (file: File | undefined) => {
    if (!file) return;
    const done = await attempt(async () => {
      const cards = new Map((await loadCards(lang)).map((card) => [card.slug, card]));
      const backup = readBackup(await file.text(), new Set([...cards.keys(), GOALS_ROW]));
      if (!backup) return false;
      await restoreBackup(backup, (slug) => cards.get(slug)?.scoreOrder === 'low');
      return true;
    }, false);
    setMessage(done ? t.restored : t.restoreFailed);
    if (done) await load();
  };
  if (failed) return <p>{t.loadFailed} <button type="button" className="btn-quiet ml-2" onClick={() => void load()}>{t.retry}</button></p>;
  if (!lists) return <div className="min-h-96" aria-busy="true" />;

  const section = (title: string, games: Card[], empty: string) => (
    <section className="mt-8">
      <h2 className="mb-4 text-2xl">{title}</h2>
      {games.length ? <ul className="game-grid">{games.map((game) => <li key={game.slug}><GameCard game={game} lang={lang} /></li>)}</ul> : <p className="text-soft">{empty}</p>}
    </section>
  );
  return (
    <>
      {section(t.favorites, lists.favorites, t.noFavorites)}
      {section(t.recentlyPlayed, lists.recent, t.noRecent)}
      <section className="mt-8 max-w-3xl">
        <h2 className="mb-4 text-2xl">{t.bests}</h2>
        {!lists.bests.length ? <p className="text-soft">{t.noBests}</p> : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {lists.bests.map(({ card, record: { mode, score } }) => {
              const level = mode === 'easy' || mode === 'medium' || mode === 'hard' || mode === 'daily' ? translate(mode) : mode;
              const value = card.scoreUnit === 'time'
                ? Math.floor(score / 60) + ':' + String(score % 60).padStart(2, '0')
                : numbers.format(score);
              return (
                <li key={JSON.stringify([card.slug, mode])}>
                  <a className="flex items-center gap-3 p-3 hover:text-link" href={path(lang, mode === 'daily' && card.slug === 'sudoku' ? 'daily-sudoku/' : `games/${card.slug}/`)}>
                    <img className="hidden rounded-lg sm:block" src={`/covers/${card.slug}.svg`} alt="" width={80} height={50} loading="lazy" />
                    <span className="min-w-0 flex-1 wrap-anywhere font-bold">{card.title}
                      {mode !== 'classic' && <span className="block text-sm font-normal text-soft">{level}</span>}
                    </span>
                    <span className="text-right text-sm text-soft">{translate(card.scoreUnit)}
                      <strong className="block text-lg text-ink tabular-nums">{value}</strong>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-line pt-6 text-sm text-soft">
        <p className="max-w-prose">{t.localNote} {t.backupNote}</p>
        <button type="button" className="btn-quiet" onClick={() => void save()}>{t.backup}</button>
        <label className="btn-quiet cursor-pointer focus-within:outline-3">{t.restore}
          <input type="file" accept=".json,application/json" className="sr-only" onChange={(event) => {
            void restore(event.target.files?.[0]);
            event.target.value = '';
          }} />
        </label>
        <button type="button" className="btn-quiet" onClick={() => void clear()}>{t.clear}</button>
        <p role="status">{message}</p>
      </div>
    </>
  );
}
