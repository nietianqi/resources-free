import { formatTime, localized, type GameMain, type GameModule, type Random, type SoundName, type StringKey } from '@gp/game-sdk';
import base from './desk.css?inline';
import { patch, type Part } from './part.ts';

export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS: Level[] = ['easy', 'medium', 'hard'];
export type Lang = 'en' | 'zh' | 'ja' | 'es' | 'pt';
export const LANGS: Lang[] = ['en', 'zh', 'ja', 'es', 'pt'];
export interface Base {
  score: number;
  over: boolean;
  /** Null is a draw. Without a value the game just ends. */
  won?: boolean | null;
  /** Sounds of the last change. The frame plays and clears them. */
  noise: SoundName[];
}
export const blank = (): Base => ({ score: 0, over: false, noise: [] });
export type Words = Record<string, string>;
export type Stat = [key: StringKey, value: string | number] | [key: string, value: string | number, label: string];
/** A game made of buttons and texts. The rules change the state, the view says how it looks. */
export interface Desk<S extends Base> {
  /** Size of the drawing in px. It is scaled to the screen. */
  width: number;
  height: number;
  make(random: Random, level: Level, lang: Lang): S;
  /** A button was pressed. */
  act(s: S, name: string, random: Random, lang: Lang): void;
  /** Time goes by. Returns true when something changed that can be seen. */
  tick?(s: S, dt: number, random: Random, lang: Lang): boolean;
  view(s: S, words: Words, lang: Lang): Part[];
  /** Name of the button that belongs to a key. */
  key?(s: S, key: string): string | undefined;
  words?: Record<Lang, Words>;
  levels?: boolean;
  /** What counts: points, moves (fewer are better), seconds (fewer are better) or wins in a row. */
  unit?: 'score' | 'moves' | 'time' | 'streak';
  /** Starts with a panel, because the clock runs at once. */
  timed?: boolean;
  /** Fingers draw over the buttons: name, then name~ for each button on the way, then drop~. */
  drag?: boolean;
  /** Buttons work when the finger comes down, not when it is lifted. */
  fast?: boolean;
  stats?(s: S, words: Words): Stat[];
  detail?(s: S, words: Words): string;
  css?: string;
}

export function desk<S extends Base>(game: Desk<S>): Required<GameModule> {
  const unit = game.unit ?? 'score';
  const main: GameMain = (shell) => {
    const { t, client } = shell;
    const code = client.locale.toLowerCase().split('-')[0] as Lang;
    const lang = LANGS.includes(code) ? code : 'en';
    const words = game.words ? localized(lang, game.words) : {};
    interface Saved { v: 1; lang: Lang; level: Level; streak: Partial<Record<Level, number>>; time: number; s?: S }
    const saved = client.save as Saved | null;
    const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.streak?.[l]) || 0])) as Record<Level, number>;
    let level: Level = game.levels && LEVELS.includes(saved?.level as Level) ? saved!.level : 'easy';
    const mode = () => (game.levels ? level : 'classic');
    let s: S;
    let time = 0;
    let done = false;
    let started = false;
    const board = document.createElement('div');
    board.className = 'desk';
    shell.stage.append(board);
    new ResizeObserver(() => {
      const scale = Math.min(shell.stage.clientWidth / game.width, shell.stage.clientHeight / game.height, 1.7);
      board.style.cssText = `width:${game.width}px;height:${game.height}px;transform:translate(-50%,-50%) scale(${scale})`;
    }).observe(shell.stage);
    const store = () => client.store({ v: 1, lang, level, streak, time, s: game.timed || s.over ? undefined : { ...s, noise: [] } } satisfies Saved);
    const stats = () => {
      for (const [key, value, label] of game.stats?.(s, words) ?? []) shell.stat(key, value, label!);
      if (unit === 'streak') return shell.stat('streak', streak[level]);
      const best = client.bests[mode()];
      const show = (value: number) => (unit === 'time' ? formatTime(value) : value);
      shell.stat(unit, show(unit === 'time' ? time : s.score));
      shell.stat('best', best === undefined ? '–' : show(best));
    };
    const render = () => {
      patch(board, game.view(s, words, lang));
      stats();
    };
    const changed = () => {
      for (const name of new Set(s.noise)) shell.sound(name);
      s.noise = [];
      render();
      if (s.over && !done) finish();
      else if (!game.timed) store();
    };
    const finish = () => {
      done = true;
      const won = s.won !== false;
      let best = false;
      if (unit === 'streak') {
        if (s.won) best = client.submitScore(++streak[level], level) && streak[level] > 1;
        else if (s.won === false) streak[level] = 0;
      } else if (won) best = client.submitScore(unit === 'time' ? Math.max(1, Math.floor(time)) : s.score, mode());
      store();
      client.over(!!s.won, mode());
      stats();
      const current = s;
      const detail = game.detail?.(s, words) ?? (unit === 'time' ? `${t('time')}: ${formatTime(time)}` : unit === 'streak' ? `${t('streak')}: ${streak[level]}` : `${t(unit)}: ${s.score}`);
      setTimeout(() => {
        if (current !== s) return;
        shell.sound(s.won === false && !best ? 'lose' : 'win');
        shell.show({ title: t(best && unit !== 'streak' ? 'newBest' : s.won ? 'win' : s.won === null ? 'draw' : 'lose'), detail, actions: [{ label: 'again', run: start }] });
      }, 1000);
    };
    const act = (name: string) => {
      if (shell.blocked || s.over) return;
      game.act(s, name, Math.random, lang);
      changed();
    };
    const fresh = () => {
      s = game.make(Math.random, level, lang);
      s.noise = [];
      time = 0;
      done = false;
    };
    const start = () => {
      shell.hide();
      fresh();
      started = true;
      client.start();
      render();
      if (!game.timed) store();
    };
    const intro = () => {
      if (!game.timed) return start();
      fresh();
      started = false;
      render();
      shell.show({ title: shell.title, actions: [{ label: 'play', run: start }] });
    };
    const named = (target: Element | null) => target?.closest<HTMLButtonElement>('[data-act]:not(:disabled)')?.dataset.act;
    board.addEventListener('click', (event) => {
      // With a finger on the board the drawing has already done the work.
      if ((game.drag || game.fast) && event.detail) return;
      const name = named(event.target as Element);
      if (name) act(name);
    });
    if (game.fast) board.addEventListener('pointerdown', (event) => {
      const name = event.button ? undefined : named(event.target as Element);
      if (name) act(name);
    });
    if (game.drag) {
      let last: string | undefined;
      board.style.touchAction = 'none';
      board.classList.add('drag');
      board.addEventListener('pointerdown', (event) => {
        last = named(event.target as Element);
        if (last) act(last);
      });
      window.addEventListener('pointermove', (event) => {
        if (!last) return;
        const name = named(document.elementFromPoint(event.clientX, event.clientY));
        if (!name || name === last) return;
        last = name;
        act(`${name}~`);
      });
      const drop = () => {
        if (last) act('drop~');
        last = undefined;
      };
      window.addEventListener('pointerup', drop);
      window.addEventListener('pointercancel', drop);
    }
    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || shell.blocked || event.target instanceof HTMLSelectElement) return;
      if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) return;
      const name = game.key?.(s, event.key);
      if (name === undefined) return;
      event.preventDefault();
      act(name);
    });
    client.on('pause', () => {
      if (game.timed && started && !s.over && !shell.blocked) shell.show({ title: t('paused'), actions: [{ label: 'resume', run: () => {} }] });
    });
    shell.button('newGame', 'restart', start);
    if (game.levels) shell.select('difficulty', LEVELS.map((value) => ({ value, text: t(value) })), level, (value) => {
      level = value as Level;
      start();
    });
    if (game.tick || unit === 'time') {
      let before = performance.now();
      const loop = (now: number) => {
        const dt = Math.min(0.1, (now - before) / 1000);
        before = now;
        if (started && !s.over && !shell.blocked && !document.hidden) {
          time += dt;
          if (game.tick?.(s, dt, Math.random, lang)) changed();
          else stats();
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    // Lets the picture tool play the real game while it is being made.
    if (import.meta.env.DEV) Object.assign(window, { gpDesk: (player: (s: S, act: (name: string) => void, tick: (dt: number) => void) => void) => {
      player(s, (name) => game.act(s, name, Math.random, lang), (dt) => {
        time += dt;
        game.tick?.(s, dt, Math.random, lang);
      });
      s.noise = [];
      render();
      if (s.over && !done) finish();
    } });
    if (!game.timed && saved?.v === 1 && saved.s && saved.lang === lang) {
      fresh();
      s = saved.s;
      time = Number(saved.time) || 0;
      started = true;
      client.start();
      render();
    } else intro();
  };
  return { default: main, css: base + (game.css ?? '') };
}
