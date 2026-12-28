import { formatTime, h, localDate, localized, nextStreak, type DayStreak, type GameMain } from '@gp/game-sdk';
import { conflicts, DAILY_VERSION, dailyPuzzle, generate, PEERS, type Grid, type Level, type Puzzle } from './logic.ts';
import css from './style.css?inline';

interface Progress { grid: Grid; notes: number[]; seconds: number }
interface State extends Puzzle, Progress { level: Level }
/** The puzzle itself is made again from date and version, so only the progress is stored. */
interface Daily extends Progress { date: string; version: number; done: boolean }
/** The free puzzle stays at the top level, as in saves from before the daily puzzle existed. */
interface Save extends Partial<State> { daily?: Daily; streak?: DayStreak; playing?: 'daily' }
const DAILY_NAME = { en: 'Daily Sudoku', zh: '每日数独', ja: '今日の数独', es: 'Sudoku diario', pt: 'Sudoku diário' };
const LEVELS: Level[] = ['easy', 'medium', 'hard'];

const isGrid = (g: unknown) => Array.isArray(g) && g.length === 81 && g.every(Number.isFinite);
const isState = (value: unknown): value is State => {
  const s = value as State | null;
  return !!s && LEVELS.includes(s.level) && Number.isFinite(s.seconds) &&
    [s.givens, s.solution, s.grid, s.notes].every(isGrid);
};
const isDaily = (value: unknown): value is Daily => {
  const d = value as Daily | null | undefined;
  return !!d && typeof d.date === 'string' && Number.isFinite(d.seconds) && isGrid(d.grid) && isGrid(d.notes);
};
const isStreak = (value: unknown): value is DayStreak => {
  const s = value as DayStreak | null | undefined;
  return !!s && /^\d{4}-\d\d-\d\d$/.test(s.last) && Number.isInteger(s.days);
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const make = (level: Level): State => {
    const puzzle = generate(level, Math.random);
    return { ...puzzle, level, grid: [...puzzle.givens], notes: Array(81).fill(0), seconds: 0 };
  };
  const pick = ({ level, givens, solution, grid, notes, seconds }: State): State => ({ level, givens, solution, grid, notes, seconds });
  const saved = client.save as Save | null;
  let free = isState(saved) ? pick(saved) : null;
  let daily = isDaily(saved?.daily) ? saved.daily : null;
  let streak = isStreak(saved?.streak) ? saved.streak : null;
  let mode: Level | 'daily' = free?.level ?? 'easy';
  // What is on the board: either the free puzzle or the daily one.
  let puzzle: Puzzle = { givens: [], solution: [] };
  let state: Progress = { grid: Array(81).fill(0), notes: Array(81).fill(0), seconds: 0 };
  let selected = 0;
  let noting = false;
  let done = false;

  const persist = () => {
    const save: Save = { ...free, ...(daily && { daily }), ...(streak && { streak }), ...(mode === 'daily' && { playing: 'daily' }) };
    client.store(Object.keys(save).length ? save : null);
  };
  const cells = state.grid.map((_, i) =>
    h('button', {
      type: 'button',
      class: '',
      onclick: () => {
        selected = i;
        render();
      },
    }));
  const board = h('div', { class: 'sudoku' }, ...cells);
  shell.stage.append(board);

  const render = () => {
    const bad = conflicts(state.grid);
    const value = state.grid[selected];
    cells.forEach((cell, i) => {
      const v = state.grid[i];
      cell.className = [
        i % 9 === 2 || i % 9 === 5 ? 'r' : '',
        [2, 5].includes(Math.floor(i / 9)) ? 'b' : '',
        puzzle.givens[i] ? 'given' : '',
        PEERS[selected].includes(i) ? 'peer' : '',
        value && v === value ? 'same' : '',
        bad.has(i) ? 'bad' : '',
        i === selected ? 'on' : '',
      ].join(' ');
      cell.tabIndex = i === selected ? 0 : -1;
      cell.setAttribute('aria-label', `${Math.floor(i / 9) + 1}-${(i % 9) + 1}: ${v || '–'}`);
      if (v || !state.notes[i]) cell.textContent = v ? String(v) : '';
      else
        cell.replaceChildren(h('small', {}, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => h('span', {}, state.notes[i] & (1 << d) ? String(d) : ''))));
    });
    digits.forEach((button, i) => (button.disabled = state.grid.filter((v) => v === i + 1).length >= 9 && !bad.size));
    noteButton.setAttribute('aria-pressed', String(noting));
    showTime();
  };
  const showTime = () => {
    shell.stat('time', formatTime(state.seconds));
    const best = client.bests[mode];
    shell.stat('best', best === undefined ? '–' : formatTime(best));
  };
  const enter = (digit: number) => {
    if (done || shell.blocked || puzzle.givens[selected]) return;
    if (noting && digit) {
      if (state.grid[selected]) return;
      state.notes[selected] ^= 1 << digit;
    } else {
      state.grid[selected] = state.grid[selected] === digit ? 0 : digit;
      state.notes[selected] = 0;
      if (state.grid[selected]) for (const p of PEERS[selected]) state.notes[p] &= ~(1 << digit);
    }
    shell.sound('tap');
    render();
    if (state.grid.every((v, i) => v === puzzle.solution[i])) finish();
    else persist();
  };
  const finish = () => {
    done = true;
    const isBest = client.submitScore(state.seconds, mode);
    client.over(true, mode);
    if (mode === 'daily' && daily) {
      daily.done = true;
      streak = nextStreak(streak, daily.date);
    } else free = null;
    persist();
    shell.sound('win');
    showTime();
    if (mode === 'daily') return showDailyResult();
    const level = mode;
    shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(state.seconds)}`, actions: [{ label: 'again', run: () => start(level) }] });
  };
  const dailyResult = () => `${t('time')}: ${formatTime(state.seconds)} · ${t('dayStreak')}: ${streak?.days ?? 1}`;
  const showDailyResult = (note = '') => shell.show({
    title: t('dailyDone'),
    detail: dailyResult() + (note && ` · ${note}`),
    actions: [{ label: 'freePlay', run: () => resume(free?.level ?? 'easy') }, { label: 'share', run: () => void shareDaily() }],
  });
  const shareDaily = async () => {
    const lang = client.locale.toLowerCase().split('-')[0];
    const url = new URL(`${lang in DAILY_NAME && lang !== 'en' ? `/${lang}` : ''}/daily-sudoku/`, location.origin).href;
    const text = `${localized(lang, DAILY_NAME)} ${daily!.date}\n${dailyResult()}`;
    showDailyResult();
    if (navigator.share) return navigator.share({ text, url }).catch(() => {});
    await navigator.clipboard?.writeText(`${text}\n${url}`).then(() => {
      if (mode === 'daily' && done) showDailyResult(t('copied'));
    }, () => {});
  };
  const open = (next: Level | 'daily', from: Puzzle, progress: Progress) => {
    shell.hide();
    mode = next;
    puzzle = from;
    state = progress;
    selected = Math.max(0, state.grid.indexOf(0));
    done = next === 'daily' && !!daily?.done;
    // Restarting the daily puzzle would only reset its clock.
    restart.disabled = next === 'daily';
    picker.value = next;
    if (!done) client.start();
    render();
    if (done) showDailyResult();
  };
  const resume = (level: Level) => {
    if (free?.level !== level) free = make(level);
    open(level, free, free);
    persist();
  };
  const start = (level: Level) => {
    free = null;
    resume(level);
  };
  const openDaily = () => {
    const date = localDate();
    const today = dailyPuzzle(date);
    const usable = daily?.date === date && daily.version === DAILY_VERSION && today.givens.every((v, i) => !v || daily!.grid[i] === v);
    if (!daily || !usable) daily = { date, version: DAILY_VERSION, done: false, grid: [...today.givens], notes: Array(81).fill(0), seconds: 0 };
    open('daily', today, daily);
    persist();
  };

  const tool = (label: string, run: () => void) => h('button', { type: 'button', class: 'gp-tool', onclick: run }, label);
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => tool(String(d), () => enter(d)));
  const noteButton = tool(t('notes'), () => {
    noting = !noting;
    render();
  });
  shell.tools.append(
    h('div', { class: 'digits' }, ...digits),
    noteButton,
    tool(t('erase'), () => enter(0)),
    tool(t('hint'), () => {
      if (done || shell.blocked) return;
      if (state.grid[selected] === puzzle.solution[selected]) selected = state.grid.findIndex((v, i) => v !== puzzle.solution[i]);
      if (selected < 0) return;
      noting = false;
      state.grid[selected] = 0;
      state.seconds += 30; // a hint costs half a minute
      enter(puzzle.solution[selected]);
    }),
  );
  const restart = shell.button('newGame', 'restart', () => mode !== 'daily' && start(mode));
  const picker = shell.select('difficulty', (['daily', ...LEVELS] as const).map((value) => ({ value, text: t(value) })), mode, (value) => {
    if (value === 'daily') openDaily();
    else if (mode === 'daily') resume(value as Level); // back to the free puzzle left behind
    else start(value as Level);
  });
  // A tab left open overnight moves on to the new puzzle. An unfinished one may still be finished.
  client.on('resume', () => {
    if (mode === 'daily' && done && daily?.date !== localDate()) openDaily();
  });

  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLSelectElement || event.ctrlKey || event.metaKey) return;
    const step = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step) {
      event.preventDefault();
      const next = selected + step;
      if (next >= 0 && next < 81 && (Math.abs(step) === 9 || Math.floor(next / 9) === Math.floor(selected / 9))) selected = next;
      render();
      cells[selected].focus();
    } else if (/^[1-9]$/.test(event.key)) enter(Number(event.key));
    else if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') enter(0);
    else if (event.key === 'n') noteButton.click();
  });
  setInterval(() => {
    if (done || shell.blocked || document.hidden) return;
    state.seconds++;
    showTime();
    if (state.seconds % 10 === 0) persist();
  }, 1000);
  if (client.mode === 'daily' || saved?.playing === 'daily') openDaily();
  else {
    free ??= make('easy');
    open(free.level, free, free);
  }
};
export { css };
export default main;
