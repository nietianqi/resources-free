import { formatTime, h, type GameMain, type GameModule, type Random } from '@gp/game-sdk';
import base from './sketch.css?inline';

export type Level = 'easy' | 'medium' | 'hard';
/** One step of a finger or mouse on the board. Positions are in the units of the drawing. */
export interface Touch {
  phase: 'down' | 'move' | 'up';
  x: number;
  y: number;
  /** Where the finger came down, and the state at that time. */
  x0: number;
  y0: number;
  first: number[];
  /** True once the finger has moved away from where it came down. */
  far: boolean;
  /** The right mouse button, or the × tool. */
  cross: boolean;
}
export interface Sketch<P> {
  make(level: Level, random: Random): P;
  /** Width and height of the drawing. */
  size(p: P): [number, number];
  open(p: P): number[];
  /** SVG for the whole board. `touch` is the finger that is down right now. */
  draw(p: P, s: number[], touch: Touch | null): string;
  /** The new state, or null when nothing changes. */
  act(p: P, s: number[], touch: Touch): number[] | null;
  solved(p: P, s: number[]): boolean;
  /** Does one right step. Null when there is none to show. */
  hint?(p: P, s: number[], random: Random): number[] | null;
  /** Arrow keys and digits. */
  key?(p: P, s: number[], key: string): number[] | null;
  /** Shows a × tool that is the same as the right mouse button. */
  cross?: boolean;
  /** A counter next to the time. */
  count?(p: P, s: number[]): string | number;
  /** So many values at the end of the state are only a selection. Undo skips them. */
  loose?: number;
  /** Extra seconds for a mistake. */
  fee?(before: number[], after: number[]): number;
  css?: string;
}
interface Save<P> { v: 1; level: Level; puzzle: P; s: number[]; seconds: number }
const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const HINT_COST = 20;
const NS = 'http://www.w3.org/2000/svg';

/** Changes the old drawing into the new one, so that moved shapes glide instead of being replaced. */
function morph(old: Element, now: Element): void {
  for (const { name } of [...old.attributes]) if (!now.hasAttribute(name)) old.removeAttribute(name);
  for (const { name, value } of [...now.attributes]) if (old.getAttribute(name) !== value) old.setAttribute(name, value);
  // Shapes with a name keep their element when the order changes.
  [...now.children].forEach((node, i) => {
    const name = node.getAttribute('data-k');
    if (name === null || old.children[i]?.getAttribute('data-k') === name) return;
    const same = [...old.children].find((other) => other.getAttribute('data-k') === name);
    if (same) old.insertBefore(same, old.children[i] ?? null);
  });
  const [a, b] = [[...old.children], [...now.children]];
  if (!b.length) {
    if (old.textContent !== now.textContent || a.length) old.textContent = now.textContent;
    return;
  }
  b.forEach((node, i) => {
    if (!a[i]) old.append(node);
    else if (a[i].tagName !== node.tagName) a[i].replaceWith(node);
    else morph(a[i], node);
  });
  a.slice(b.length).forEach((node) => node.remove());
}

/** Board, touch, hints, undo, timer and saving for puzzles that are drawn instead of filled in. */
export function sketch<P>(game: Sketch<P>): Required<GameModule> {
  const main: GameMain = (shell) => {
    const { t, client } = shell;
    const fresh = (level: Level): Save<P> => {
      const puzzle = game.make(level, Math.random);
      return { v: 1, level, puzzle, s: game.open(puzzle), seconds: 0 };
    };
    const old = client.save as Save<P> | null;
    const usable = () => {
      try {
        if (old?.v !== 1 || !LEVELS.includes(old.level) || !Number.isFinite(old.seconds) || !Array.isArray(old.s) || !old.s.every(Number.isFinite)) return false;
        game.draw(old.puzzle, old.s, null);
        return !game.solved(old.puzzle, old.s);
      } catch {
        return false;
      }
    };
    let state = usable() ? old! : fresh('easy');
    let history: number[][] = [];
    let touch: Touch | null = null;
    let crossing = false;
    let done = false;
    let round = 0;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'sketch');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', shell.title);
    shell.stage.append(svg);

    const showTime = () => {
      shell.stat('time', formatTime(state.seconds));
      const best = client.bests[state.level];
      shell.stat('best', best === undefined ? '–' : formatTime(best));
      if (game.count) shell.stat('goal', game.count(state.puzzle, state.s));
    };
    const render = () => {
      const [w, tall] = game.size(state.puzzle);
      const now = document.createElementNS(NS, 'svg');
      now.innerHTML = game.draw(state.puzzle, state.s, touch);
      for (const { name, value } of [...svg.attributes]) now.setAttribute(name, value);
      now.setAttribute('viewBox', `0 0 ${w} ${tall}`);
      now.setAttribute('class', `sketch${done ? ' done' : ''}${touch ? ' held' : ''}`);
      morph(svg, now);
      undo.disabled = !history.length || done;
      showTime();
    };
    const finish = () => {
      done = true;
      const { level, seconds } = state;
      const isBest = client.submitScore(seconds, level);
      client.over(true, level);
      client.store(null);
      shell.sound('win');
      render();
      const current = round;
      setTimeout(() => current === round && shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(seconds)}`, actions: [{ label: 'again', run: () => start(level) }] }), 900);
    };
    /** Keeps the state before a step for undo and looks whether the puzzle is finished. */
    const settle = (before: number[]) => {
      const same = before.length === state.s.length && before.every((v, i) => v === state.s[i] || i >= before.length - (game.loose ?? 0));
      state.seconds += game.fee?.(before, state.s) ?? 0;
      if (!same) {
        history.push(before);
        if (history.length > 400) history.shift();
        shell.sound('tap');
      }
      if (game.solved(state.puzzle, state.s)) finish();
      else {
        client.store(state);
        render();
      }
    };
    const start = (level: Level) => {
      round++;
      shell.hide();
      state = fresh(level);
      history = [];
      touch = null;
      done = false;
      svg.replaceChildren();
      client.start();
      client.store(state);
      render();
    };

    const place = (event: PointerEvent): [number, number] => {
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
      return [point.x, point.y];
    };
    const apply = () => {
      const now = game.act(state.puzzle, state.s, touch!);
      if (now) state.s = now;
    };
    svg.addEventListener('pointerdown', (event) => {
      if (done || shell.blocked || touch || !svg.getScreenCTM()) return;
      event.preventDefault();
      svg.setPointerCapture(event.pointerId);
      const [x, y] = place(event);
      touch = { phase: 'down', x, y, x0: x, y0: y, first: [...state.s], far: false, cross: crossing || event.button === 2 };
      apply();
      render();
    });
    svg.addEventListener('pointermove', (event) => {
      if (!touch) return;
      const [x, y] = place(event);
      const [w] = game.size(state.puzzle);
      // Quick strokes skip pixels, so the way between two events is walked in small steps.
      const [fromX, fromY] = [touch.x, touch.y];
      const n = Math.min(60, Math.max(1, Math.ceil(Math.hypot(x - fromX, y - fromY) / 0.2)));
      for (let k = 1; k <= n; k++) {
        const [px, py] = [fromX + ((x - fromX) * k) / n, fromY + ((y - fromY) * k) / n];
        touch = { ...touch, phase: 'move', x: px, y: py, far: touch.far || Math.hypot(px - touch.x0, py - touch.y0) > Math.max(0.3, w * 0.018) };
        apply();
      }
      render();
    });
    const lift = () => {
      if (!touch) return;
      touch = { ...touch, phase: 'up' };
      apply();
      const { first } = touch;
      touch = null;
      settle(first);
    };
    svg.addEventListener('pointerup', lift);
    svg.addEventListener('pointercancel', () => {
      if (!touch) return;
      state.s = touch.first;
      touch = null;
      render();
    });
    svg.addEventListener('contextmenu', (event) => event.preventDefault());
    if (game.key) window.addEventListener('keydown', (event) => {
      if (done || shell.blocked || touch || event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return;
      const now = game.key!(state.puzzle, state.s, event.key);
      if (!now) return;
      event.preventDefault();
      const before = state.s;
      state.s = now;
      settle(before);
    });

    const tool = (label: string, run: (node: HTMLButtonElement) => void, pressed?: boolean) => {
      const node: HTMLButtonElement = h('button', { type: 'button', class: 'gp-tool', 'aria-pressed': pressed === undefined ? undefined : String(pressed), onclick: () => run(node) }, label);
      shell.tools.append(node);
      return node;
    };
    if (game.cross) tool('×', (node) => {
      crossing = !crossing;
      node.setAttribute('aria-pressed', String(crossing));
    }, false).setAttribute('aria-label', t('mark'));
    if (game.hint) tool(t('hint'), () => {
      if (done || shell.blocked || touch) return;
      const now = game.hint!(state.puzzle, state.s, Math.random);
      if (!now) return;
      const before = state.s;
      state.s = now;
      state.seconds += HINT_COST;
      settle(before);
    });
    const undo = shell.button('undo', 'undo', () => {
      const last = history.pop();
      if (!last || done || shell.blocked) return;
      state.s = last;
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
    render();
  };
  return { default: main, css: base + (game.css ?? '') };
}
