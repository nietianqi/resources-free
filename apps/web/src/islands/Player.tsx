import { useCallback, useEffect, useRef, useState } from 'react';
import { localDate } from '@gp/game-sdk/daily';
import { GameHost } from '@gp/game-sdk/host';
import { path, type Lang } from '../i18n/config.ts';
import type { UI } from '../i18n/ui.ts';
import { showGameAd } from '../lib/ads.ts';
import { goalsFor, goalText, reached, type Goal, type Result } from '../lib/challenges.ts';
import { isFavorite, loadBests, loadGoals, loadSave, recordGoal, recordPlay, recordScore, setFavorite, writeSave } from '../lib/db.ts';
import { track } from '../lib/track.ts';

interface Props {
  slug: string;
  title: string;
  playLabel: string;
  coverAlt: string;
  /** Opens the game in this mode. Without it the address may name one, as in ?mode=daily. */
  mode?: string;
  lang: Lang;
  src: string;
  /** The game speaks the SDK protocol. Other games count as ready once their page has loaded. */
  sdk: boolean;
  scoreOrder: 'high' | 'low';
  t: Pick<UI, 'play' | 'loading' | 'gameError' | 'retry' | 'fullscreen' | 'exitFullscreen' | 'favorite' | 'unfavorite' | 'share' | 'copied' | 'goalToday' | 'goalDone' | 'goalScore' | 'goalAtMost' | 'goalWin' | 'goalFinish'>;
}
type State = 'idle' | 'loading' | 'running' | 'error';
const TIMEOUT = 25_000;
const MUTED = 'player:muted';

/** Links such as /games/sudoku/?mode=daily open a game in that mode. */
const withMode = (src: string, fixed?: string) => {
  const mode = fixed ?? new URLSearchParams(location.search).get('mode');
  return mode && /^[a-z0-9-]{1,32}$/.test(mode) ? `${src}&mode=${mode}` : src;
};
const readMuted = () => {
  try {
    return localStorage.getItem(MUTED) === '1';
  } catch {
    return false;
  }
};

export default function Player({ slug, title, playLabel, coverAlt, mode, lang, src, sdk, scoreOrder, t }: Props) {
  const settled = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<State>('idle');
  const [attemptNo, setAttemptNo] = useState(0);
  const [favorite, setFav] = useState(false);
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState(false);
  /** Today's goal for this game, if it has one, and how many goals are done once it is reached. */
  const [goal, setGoal] = useState<Goal | null>(null);
  const [done, setDone] = useState(0);
  const open = state === 'loading' || state === 'running';

  useEffect(() => void isFavorite(slug).then(setFav), [slug]);

  useEffect(() => {
    const today = localDate();
    const mine = goalsFor(today).find((g) => g.slug === slug);
    if (!mine) return;
    setGoal(mine);
    void loadGoals(today).then((progress) => progress.done.includes(slug) && setDone(progress.done.length));
  }, [slug]);
  const judge = useCallback(async (result: Result) => {
    const today = localDate();
    const mine = goalsFor(today).find((g) => g.slug === slug);
    if (!mine || !reached(mine, result)) return;
    const before = await loadGoals(today);
    const progress = await recordGoal(slug, today);
    setGoal(mine);
    if (!progress) return;
    setDone(progress.done.length);
    if (!before.done.includes(slug)) track('goal_done', slug, { kind: mine.kind });
  }, [slug]);

  const play = () => {
    settled.current = false;
    setAttemptNo((n) => n + 1);
    setState('loading');
    track('game_open', slug, { sdk });
  };
  // On a slow connection people press Play before this script has loaded. The page notes that press.
  useEffect(() => {
    if (window.playPressed) play();
  }, []);
  const ready = useCallback(() => {
    if (settled.current) return;
    settled.current = true;
    void recordPlay(slug);
    track('game_ready', slug, { sdk });
    setState('running');
    frame.current?.focus();
  }, [slug, sdk]);
  const fail = useCallback((reason: string) => {
    settled.current = true;
    setState('error');
    track('game_error', slug, { reason });
  }, [slug]);

  // One host for each iframe. The iframe gets its address only after the host is listening.
  useEffect(() => {
    if (!open || !frame.current) return;
    if (!src.startsWith('/') && new URL(src).origin === location.origin) {
      fail('origin');
      return;
    }
    if (!sdk) {
      frame.current.src = src;
      return;
    }
    const host = new GameHost(frame.current, src, {
      init: async () => ({ locale: lang, muted: readMuted(), bests: await loadBests(slug), save: await loadSave(slug) }),
      ready,
      error: () => fail('sdk'),
      start: () => track('game_start', slug),
      over: (mode, won) => {
        track('game_over', slug, { mode, won });
        void judge({ type: 'over', mode, won });
      },
      score: (mode, score) => {
        void recordScore(slug, mode, score, scoreOrder);
        void judge({ type: 'score', mode, score });
      },
      save: (data) => void writeSave(slug, data),
      muted: (muted) => {
        try {
          localStorage.setItem(MUTED, muted ? '1' : '0');
        } catch {
          /* storage blocked */
        }
      },
      ad: (kind) => showGameAd(kind, `${slug}-${kind}`),
    });
    frame.current.src = src.startsWith('/') ? withMode(src, mode) : src;
    return () => host.destroy();
  }, [open, sdk, attemptNo, slug, src, mode, lang, scoreOrder, ready, fail, judge]);

  useEffect(() => {
    if (state !== 'loading') return;
    const timer = setTimeout(() => { if (!settled.current) fail('timeout'); }, TIMEOUT);
    return () => clearTimeout(timer);
  }, [state, attemptNo, fail]);

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = full ? 'hidden' : '';
  }, [full]);

  const toggleFull = async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (full) return setFull(false);
    try {
      await box.current!.requestFullscreen();
    } catch {
      setFull(true); // iPhones have no element fullscreen, so the box covers the page instead
    }
    frame.current?.focus();
  };
  const share = async () => {
    const url = location.origin + location.pathname;
    track('share', slug);
    if (navigator.share) return navigator.share({ title, url }).catch(() => {});
    await navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }, () => {});
  };
  const toggleFavorite = async () => {
    const next = !favorite;
    if (await setFavorite(slug, next)) {
      setFav(next);
      if (next) track('favorite', slug);
    }
  };

  return (
    <div ref={box} className={full ? 'fixed inset-0 z-50 flex flex-col bg-bar' : ''}>
      <div className={`relative overflow-hidden bg-bar ${full ? 'min-h-0 flex-1' : 'h-[min(74svh,125vw)] max-h-[44rem] min-h-96 rounded-xl'}`}>
        {open && (
          <iframe
            key={attemptNo}
            ref={frame}
            title={title}
            className="absolute inset-0 h-full w-full border-0"
            allow="autoplay; fullscreen; gamepad"
            sandbox="allow-scripts allow-same-origin allow-pointer-lock"
            onLoad={() => !sdk && frame.current?.src && ready()}
          />
        )}
        {state !== 'running' && (
          <div className="absolute inset-0 grid place-items-center">
            <img src={`/covers/${slug}.svg`} alt={coverAlt} width={640} height={400} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
            {state === 'idle' && (
              <button type="button" data-play onClick={play} aria-label={playLabel} className="btn-sun relative min-h-16 px-9 font-display text-2xl shadow-lg">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z" /></svg>
                {t.play}
              </button>
            )}
            {state === 'loading' && (
              <p role="status" className="relative flex items-center gap-3 rounded-xl bg-bar px-6 py-4 text-bar-ink">
                <span className="size-5 animate-spin rounded-full border-2 border-bar-soft border-t-sun" aria-hidden="true" />
                {t.loading}
              </p>
            )}
            {state === 'error' && (
              <div role="alert" className="relative m-4 max-w-sm rounded-xl bg-bar p-6 text-center text-bar-ink">
                <p className="mb-4">{t.gameError}</p>
                <button type="button" className="btn-sun" onClick={play}>{t.retry}</button>
              </div>
            )}
          </div>
        )}
      </div>
      <div className={`flex items-center gap-2 ${full ? 'p-2' : 'mt-3'}`}>
        <button type="button" className="btn-quiet" onClick={() => void toggleFavorite()} aria-pressed={favorite} aria-label={favorite ? t.unfavorite : t.favorite} title={favorite ? t.unfavorite : t.favorite}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill={favorite ? '#e2435a' : 'none'} stroke={favorite ? '#e2435a' : 'currentColor'} strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 20C4 14 3 10.5 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5c0 2-1 5.5-9 11.5z" /></svg>
        </button>
        <button type="button" className="btn-quiet" onClick={() => void share()}>{t.share}</button>
        <span role="status" className="text-sm text-soft">{copied && t.copied}</span>
        <button type="button" className="btn-quiet ml-auto" disabled={!open} hidden={!open} onClick={() => void toggleFull()}>{full ? t.exitFullscreen : t.fullscreen}</button>
      </div>
      {goal && !full && (
        <a data-goal href={path(lang, 'daily/')} className="mt-3 flex min-h-11 items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2 text-sm hover:border-link">
          <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full border-2 ${done ? 'border-link bg-link text-page' : 'border-soft'}`}>{done ? '✓' : ''}</span>
          <span role="status">{done ? t.goalDone.replace('{n}', String(done)) : <><strong>{t.goalToday}:</strong> {goalText(goal, t, lang)}</>}</span>
        </a>
      )}
    </div>
  );
}
