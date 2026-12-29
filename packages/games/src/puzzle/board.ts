import { formatTime, h, type GameMain, type GameModule, type Random } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import type { Level, Puzzle } from './types.ts';
import base from './board.css?inline';

export interface GridGame<P extends Puzzle> {
  make(level: Level, random: Random): P;
  /**
   * digits: choose a cell, then a number. cycle: a tap marks, the next one rules out, the third clears.
   * path: a tap places the next number of a row.
   */
  input: 'digits' | 'cycle' | 'path';
  /** The lowest digit. */
  from?: number;
  /** The highest digit. The size of the board when left out. */
  to?: number;
  /** Cells that break a rule right now. They turn red. */
  wrong?(puzzle: P, values: number[]): Iterable<number>;
  /** Every cell needs its value, also those that are not marked. */
  exact?: boolean;
  css: string;
  /** Adds drawings to the finished board, above or below the cells. */
  decorate?(puzzle: P, board: HTMLElement, cells: HTMLElement[]): void;
  /** Runs after every move, for counters. */
  status?(puzzle: P, values: number[], board: HTMLElement): void;
  /** The numbers beside the board count marked cells, so finished lines can fade. */
  counts?: boolean;
}
interface Save<P> { v: 1; level: Level; puzzle: P; values: number[]; notes: number[]; locked: number[]; seconds: number }
const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const HINT_COST = 20;

/** Board, input, notes, hints, undo, timer and saving for all puzzles on a square grid. */
export function gridGame<P extends Puzzle>(game: GridGame<P>): Required<GameModule> {
  const marking = game.input === 'cycle';
  /** In marking games 1 is marked, 0 ruled out and -1 open. An answer needs only the marks. */
  const isRight = (p: P, value: number, i: number) => (p.wall?.[i] != null ? true : marking && !game.exact ? (value === 1) === (p.solution[i] === 1) : value === p.solution[i]);
  const isSave = (value: unknown): value is Save<P> => {
    const s = value as Save<P> | null;
    const size = s?.puzzle ? s.puzzle.w * s.puzzle.h : 0;
    return s?.v === 1 && size > 0 && LEVELS.includes(s.level) && Number.isFinite(s.seconds) && Array.isArray(s.locked) &&
      [s.values, s.notes, s.puzzle.solution, s.puzzle.given].every((list) => Array.isArray(list) && list.length === size && list.every(Number.isInteger));
  };
  const main: GameMain = (shell) => {
    const { t, client } = shell;
    const fresh = (level: Level): Save<P> => {
      const puzzle = game.make(level, Math.random);
      return { v: 1, level, puzzle, values: [...puzzle.given], notes: puzzle.given.map(() => 0), locked: puzzle.given.flatMap((v, i) => (v >= 0 ? [i] : [])), seconds: 0 };
    };
    let state = isSave(client.save) ? client.save : fresh('easy');
    let history: { values: number[]; notes: number[] }[] = [];
    let cells: HTMLButtonElement[] = [];
    let ends: { node: HTMLElement; line: number[]; count: number }[] = [];
    let chosen = -1;
    let next = 1;
    let noting = false;
    let ruling = false;
    let done = false;
    let round = 0;
    let stroke: number | null = null;
    const board = h('div', { class: 'grid-board' });
    const pad = h('div', { class: 'grid-pad' });
    shell.stage.append(h('div', { class: 'grid-wrap' }, board, ...(game.input === 'digits' ? [pad] : [])));
    const locked = (i: number) => state.locked.includes(i) || state.puzzle.wall?.[i] != null;
    const low = game.from ?? 1;
    const high = () => game.to ?? state.puzzle.w;

    const showTime = () => {
      shell.stat('time', formatTime(state.seconds));
      const best = client.bests[state.level];
      shell.stat('best', best === undefined ? '–' : formatTime(best));
    };
    const missing = (from: number) => {
      const last = state.values.length;
      for (let k = 0; k < last; k++) {
        const v = ((from - 1 + k) % last) + 1;
        if (!state.values.includes(v)) return v;
      }
      return -1;
    };
    const render = () => {
      const { puzzle: p, values, notes } = state;
      const bad = new Set(game.wrong?.(p, values) ?? []);
      const same = !marking && chosen >= 0 && values[chosen] >= 0 ? values[chosen] : -9;
      cells.forEach((cell, i) => {
        if (p.wall?.[i] != null) return;
        const v = values[i];
        cell.dataset.v = String(v);
        cell.classList.toggle('chosen', i === chosen);
        cell.classList.toggle('same', v === same && i !== chosen);
        cell.classList.toggle('bad', bad.has(i));
        cell.classList.toggle('locked', locked(i));
        const text = cell.querySelector('b')!;
        text.textContent = marking ? (p.clue?.[i] ?? '') : v >= 0 ? String(v) : '';
        const small = cell.querySelector('small');
        if (small) small.replaceChildren(...(v < 0 ? Array.from({ length: high() - low + 1 }, (_, k) => h('i', {}, notes[i] & (1 << (k + low)) ? String(k + low) : '')) : []));
        const says = marking ? `${p.clue?.[i] ?? ''} ${['×', '●'][v] ?? '–'}` : v >= 0 ? String(v) : '–';
        cell.setAttribute('aria-label', `${Math.floor(i / p.w) + 1}-${(i % p.w) + 1}: ${says}`);
      });
      for (const { node, line, count } of ends) {
        const on = line.filter((i) => values[i] === 1).length;
        node.classList.toggle('met', on === count);
        node.classList.toggle('over', on > count);
      }
      [...pad.children].forEach((node, k) => {
        const v = k + low;
        node.classList.toggle('used', values.filter((x) => x === v).length >= p.solution.filter((x) => x === v).length);
      });
      if (game.input === 'path') shell.stat('goal', next > 0 ? next : '✓');
      undo.disabled = !history.length;
      game.status?.(p, values, board);
      showTime();
    };
    const remember = () => {
      history.push({ values: [...state.values], notes: [...state.notes] });
      if (history.length > 300) history.shift();
    };
    const settle = () => {
      render();
      if (state.values.every((v, i) => isRight(state.puzzle, v, i))) finish();
      else client.store(state);
    };
    const put = (i: number, value: number) => {
      if (done || shell.blocked || i < 0 || locked(i) || state.values[i] === value) return;
      remember();
      state.values[i] = value;
      shell.sound('tap');
      if (game.input === 'digits' && value >= 0) {
        // Notes for the same number in the same row, column or area are no longer needed.
        const { w, region } = state.puzzle;
        state.notes.forEach((_, n) => {
          if (n === i || n % w === i % w || Math.floor(n / w) === Math.floor(i / w) || (region && region[n] === region[i])) state.notes[n] &= n === i ? 0 : ~(1 << value);
        });
      }
      settle();
    };
    const type = (value: number) => {
      if (done || shell.blocked || chosen < 0 || locked(chosen)) return;
      if (noting && value >= 0 && state.values[chosen] < 0) {
        remember();
        state.notes[chosen] ^= 1 << value;
        shell.sound('tap');
        render();
        client.store(state);
      } else put(chosen, state.values[chosen] === value ? -1 : value);
    };
    const press = (i: number, rule = false) => {
      if (done || shell.blocked || i < 0 || state.puzzle.wall?.[i] != null) return;
      if (game.input === 'digits') {
        chosen = i;
        render();
      } else if (game.input === 'path') {
        chosen = i;
        if (state.values[i] > 0) {
          if (locked(i) || next === state.values[i]) next = missing(state.values[i]);
          else next = state.values[i];
          if (rule && !locked(i)) {
            next = state.values[i];
            put(i, -1);
          }
          render();
        } else if (next > 0) {
          const value = next;
          state.values[i] = value;
          next = missing(value);
          state.values[i] = -1;
          put(i, value);
        }
      }
    };
    const finish = () => {
      done = true;
      stroke = null;
      const { level, seconds } = state;
      const isBest = client.submitScore(seconds, level);
      client.over(true, level);
      client.store(null);
      shell.sound('win');
      showTime();
      board.classList.add('done');
      const current = round;
      setTimeout(() => current === round && shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(seconds)}`, actions: [{ label: 'again', run: () => start(level) }] }), 900);
    };
    const build = () => {
      const { puzzle: p } = state;
      const { w, h: rows } = p;
      const side = { top: p.top?.some((v) => v !== null), left: p.left?.some((v) => v !== null), right: p.right?.some((v) => v !== null), bottom: p.bottom?.some((v) => v !== null) };
      board.className = `grid-board ${marking ? 'marks' : 'digits'}${side.left ? ' has-left' : ''}${side.top ? ' has-top' : ''}`;
      const [across, down] = [Number(!!side.left) + Number(!!side.right), Number(!!side.top) + Number(!!side.bottom)];
      board.style.cssText = `--w:${w};--h:${rows};--a:${across};--d:${down};--l:${Number(!!side.left)};--t:${Number(!!side.top)}`;
      const at = (row: number, column: number) => `grid-area:${row + 1 + Number(!!side.top)}/${column + 1 + Number(!!side.left)}`;
      const edge = (a: number, b: number) => p.region && p.region[a] !== p.region[b];
      cells = p.solution.map((_, i) => {
        const [x, y] = [i % w, Math.floor(i / w)];
        const wall = p.wall?.[i];
        const names = [wall != null ? 'wall' : '', edge(i, i - 1) && x ? 'l' : '', edge(i, i - w) && y ? 't' : '', p.corner?.[i] ? 'has-corner' : ''];
        const cell = h('button', { type: 'button', 'data-i': i, tabindex: -1, class: names.filter(Boolean).join(' '), style: at(y, x) },
          ...(p.corner?.[i] ? [h('em', {}, p.corner[i]!)] : []), h('b', {}, wall ?? ''), ...(game.input === 'digits' && wall == null ? [h('small')] : []));
        if (wall != null) {
          cell.disabled = true;
          cell.dataset.wall = wall;
          cell.setAttribute('aria-label', wall.trim() || '■');
        }
        return cell;
      });
      cells.find((cell) => !cell.disabled)!.tabIndex = 0;
      ends = [];
      const labels: HTMLElement[] = [];
      const label = (list: (number | null)[] | undefined, place: (k: number) => string, line: (k: number) => number[]) => list?.forEach((v, k) => {
        if (v === null) return;
        const node = h('span', { class: 'end', style: place(k) }, String(v));
        labels.push(node);
        if (game.counts) ends.push({ node, line: line(k), count: v });
      });
      const row = (y: number) => Array.from({ length: w }, (_, x) => y * w + x);
      const column = (x: number) => Array.from({ length: rows }, (_, y) => y * w + x);
      label(side.top ? p.top : undefined, (x) => at(-1, x), column);
      label(side.left ? p.left : undefined, (y) => at(y, -1), row);
      label(side.right ? p.right : undefined, (y) => at(y, w), row);
      label(side.bottom ? p.bottom : undefined, (x) => at(rows, x), column);
      const signs = (p.less ?? []).map(([a, b]) => {
        const first = Math.min(a, b);
        const beside = Math.abs(a - b) === 1;
        return h('u', { class: beside ? 'beside' : 'below', style: at(Math.floor(first / w), first % w), 'aria-label': a < b ? '<' : '>' }, a < b ? '<' : '>');
      });
      board.replaceChildren(...cells, ...labels, ...signs);
      game.decorate?.(p, board, cells);
      const count = high() - low + 1;
      pad.replaceChildren(...Array.from({ length: count }, (_, k) => h('button', { type: 'button', onclick: () => type(k + low) }, String(k + low))));
      pad.style.setProperty('--k', String(count));
      next = game.input === 'path' ? missing(1) : 1;
      chosen = -1;
      history = [];
      render();
    };
    const start = (level: Level) => {
      round++;
      shell.hide();
      state = fresh(level);
      done = false;
      client.start();
      client.store(state);
      build();
    };

    const cellAt = (event: PointerEvent) => Number((document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-i]') as HTMLElement | null)?.dataset.i ?? -1);
    board.addEventListener('pointerdown', (event) => {
      const i = cellAt(event);
      if (i < 0 || done || shell.blocked) return;
      if (!marking) return press(i, event.button === 2);
      if (locked(i)) return;
      (event.target as Element).releasePointerCapture?.(event.pointerId);
      const now = state.values[i];
      // One tap marks, a second one rules out, a third clears. The right button and the tool rule out at once.
      stroke = ruling || event.button === 2 ? (now === 0 ? -1 : 0) : now === -1 ? 1 : now === 1 ? 0 : -1;
      put(i, stroke);
    });
    window.addEventListener('pointermove', (event) => {
      if (stroke === null || !event.buttons) return;
      const i = cellAt(event);
      if (i >= 0 && (stroke === -1 || state.values[i] === -1)) put(i, stroke);
    });
    window.addEventListener('pointerup', () => (stroke = null));
    window.addEventListener('pointercancel', () => (stroke = null));
    board.addEventListener('contextmenu', (event) => event.preventDefault());
    gridKeys(board, () => cells, () => state.puzzle.w);
    board.addEventListener('focusin', (event) => {
      const i = cells.indexOf(event.target as HTMLButtonElement);
      if (game.input !== 'digits' || i < 0 || i === chosen) return;
      chosen = i;
      render();
    });
    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return;
      const i = cells.indexOf(document.activeElement as HTMLButtonElement);
      if (game.input === 'digits') {
        const digit = event.key.length === 1 ? Number(event.key) : NaN;
        if (event.key.trim() && digit >= low && digit <= high()) type(digit);
        else if (event.key === 'Backspace' || event.key === 'Delete') type(-1);
        return;
      }
      if (i < 0) return;
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (marking) put(i, state.values[i] === -1 ? 1 : state.values[i] === 1 ? 0 : -1);
        else press(i);
      } else if (event.key === 'x' && marking) put(i, state.values[i] === 0 ? -1 : 0);
      else if ((event.key === 'Backspace' || event.key === 'Delete')) put(i, -1);
    });

    const tool = (label: string, run: (node: HTMLButtonElement) => void, pressed?: boolean) => {
      const node: HTMLButtonElement = h('button', { type: 'button', class: 'gp-tool', 'aria-pressed': pressed === undefined ? undefined : String(pressed), onclick: () => run(node) }, label);
      shell.tools.append(node);
      return node;
    };
    if (game.input === 'digits') {
      tool(t('notes'), (node) => {
        noting = !noting;
        node.setAttribute('aria-pressed', String(noting));
      }, false);
      tool(t('erase'), () => type(-1));
    } else if (marking) tool('×', (node) => {
      ruling = !ruling;
      node.setAttribute('aria-pressed', String(ruling));
    }, false).setAttribute('aria-label', t('mark'));
    else tool(t('erase'), () => {
      if (chosen >= 0 && state.values[chosen] > 0 && !locked(chosen)) {
        next = state.values[chosen];
        put(chosen, -1);
      }
    });
    /** Corrects a mistake if there is one, and fills in one cell otherwise. It costs time. */
    tool(t('hint'), () => {
      if (done || shell.blocked) return;
      const { values, puzzle: p } = state;
      const open = values.flatMap((v, i) => (locked(i) || isRight(p, v, i) ? [] : [i]));
      const wrong = open.filter((i) => values[i] >= 0);
      const i = wrong[0] ?? (chosen >= 0 && open.includes(chosen) ? chosen : open[Math.floor(Math.random() * open.length)]);
      if (i === undefined) return;
      remember();
      values[i] = p.solution[i];
      state.notes[i] = 0;
      state.locked.push(i);
      state.seconds += HINT_COST;
      // Undo must not take the answer away again.
      for (const step of history) step.values[i] = values[i];
      if (game.input === 'path') next = missing(values[i]);
      cells[i].classList.add('hinted');
      shell.sound('bonus');
      settle();
    });
    const undo = shell.button('undo', 'undo', () => {
      const last = history.pop();
      if (!last || done || shell.blocked) return;
      state.values = last.values;
      state.notes = last.notes;
      if (game.input === 'path') next = missing(1);
      client.store(state);
      render();
    });
    shell.button('newGame', 'restart', () => start(state.level));
    shell.select('difficulty', LEVELS.map((value) => ({ value, text: t(value) })), state.level, (value) => start(value as Level));
    setInterval(() => {
      if (done || shell.blocked || document.hidden) return;
      state.seconds++;
      showTime();
      if (state.seconds % 10 === 0) client.store(state);
    }, 1000);
    client.start();
    build();
  };
  return { default: main, css: base + game.css };
}
/** Cells that repeat a value within one of the groups. */
export function repeats(groups: number[][], values: number[]): Set<number> {
  const out = new Set<number>();
  for (const group of groups) for (const a of group) if (values[a] >= 0) for (const b of group) if (a !== b && values[a] === values[b]) out.add(a);
  return out;
}
