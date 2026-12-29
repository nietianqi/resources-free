import type { GameMain, GameModule, Random, SoundName, StringKey } from '@gp/game-sdk';
import { arcade } from '../canvas-stage.ts';

export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS: Level[] = ['easy', 'medium', 'hard'];
/** What the player is doing right now. Positions are in the units of the drawing. */
export interface Pad {
  x: number; y: number;
  /** Where the finger came down. */
  x0: number; y0: number;
  held: boolean;
  /** True for one step: the finger came down, or was lifted. */
  tap: boolean; release: boolean;
  left: boolean; right: boolean; up: boolean; down: boolean; fire: boolean;
  /** Keys that were pressed since the last step. */
  keys: string[];
}
export const idle = (): Pad => ({ x: 0, y: 0, x0: 0, y0: 0, held: false, tap: false, release: false, left: false, right: false, up: false, down: false, fire: false, keys: [] });
export interface Base {
  score: number;
  over: boolean;
  won?: boolean;
  /** Sounds of the last step. The frame plays and clears them. */
  noise: SoundName[];
}
export interface Action<S extends Base> {
  width: number;
  height: number;
  make(random: Random, level: Level): S;
  step(s: S, dt: number, pad: Pad, random: Random): void;
  draw(g: CanvasRenderingContext2D, s: S, time: number, pad: Pad): void;
  /** Three levels to choose from. */
  levels?: boolean;
  /** Counts wins in a row instead of points. */
  streak?: boolean;
  /** The best result is the lowest one. */
  low?: boolean;
  lives?(s: S): number;
  level?(s: S): string | number;
  goal?(s: S): string | number;
  /** Text of the end panel. */
  detail?(s: S): string;
  css?: string;
}
const HELD: Record<string, 'left' | 'right' | 'up' | 'down' | 'fire'> = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'fire', Enter: 'fire' };

/** Touch, keys, levels, points and records for games with rules that run step by step. */
export function action<S extends Base>(game: Action<S>): Required<GameModule> {
  const main: GameMain = (shell) => {
    const { t, client } = shell;
    const saved = client.save as { level?: Level; streak?: Partial<Record<Level, number>> } | null;
    const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.streak?.[l]) || 0])) as Record<Level, number>;
    let level: Level = game.levels && LEVELS.includes(saved?.level as Level) ? saved!.level! : 'easy';
    const mode = () => (game.levels ? level : 'classic');
    let s = game.make(Math.random, level);
    let pad = idle();
    let finger = -1;
    let shown = '';
    const stats = () => {
      const list: [StringKey, string | number][] = [];
      if (game.goal) list.push(['goal', game.goal(s)]);
      if (game.level) list.push(['level', game.level(s)]);
      if (game.streak) list.push(['streak', streak[level]]);
      else {
        list.push([game.low ? 'moves' : 'score', s.score]);
        const best = client.bests[mode()];
        list.push(['best', best === undefined ? (game.low ? '–' : s.score) : game.low ? best : Math.max(s.score, best)]);
      }
      if (game.lives) list.push(['lives', '♥'.repeat(Math.max(0, game.lives(s))) || '–']);
      const now = list.join();
      if (now === shown) return;
      shown = now;
      for (const [key, value] of list) shell.stat(key, value);
    };
    const stage = arcade(shell, {
      width: game.width,
      height: game.height,
      reset() {
        s = game.make(Math.random, level);
        pad = idle();
        finger = -1;
        stats();
      },
      update(dt) {
        game.step(s, dt, pad, Math.random);
        pad.tap = pad.release = false;
        pad.keys = [];
        for (const name of new Set(s.noise)) shell.sound(name);
        s.noise = [];
        stats();
        if (!s.over) return;
        const detail = game.detail?.(s) ?? (game.low ? `${t('moves')}: ${s.score}` : undefined);
        if (!game.streak) return stage.end(s.score, { won: s.won, mode: mode(), detail });
        streak[level] = s.won ? streak[level] + 1 : 0;
        client.store({ level, streak });
        stats();
        stage.end(streak[level], { won: s.won, mode: mode(), detail: detail ?? `${t('streak')}: ${streak[level]}` });
      },
      draw: (g, time) => game.draw(g, s, time, pad),
      pointer(kind, x, y, id) {
        if (kind === 'down') {
          if (finger >= 0) return;
          finger = id;
          Object.assign(pad, { x, y, x0: x, y0: y, held: true, tap: true });
        } else if (finger < 0 && kind === 'move') Object.assign(pad, { x, y });
        else if (finger === id) {
          Object.assign(pad, { x, y });
          if (kind === 'up') {
            finger = -1;
            pad.held = false;
            pad.release = true;
          }
        }
      },
      key(code, down) {
        const name = HELD[code];
        if (name) pad[name] = down;
        if (down) pad.keys.push(code);
        return !!name;
      },
    });
    if (game.levels) shell.select('difficulty', LEVELS.map((value) => ({ value, text: t(value) })), level, (value) => {
      level = value as Level;
      client.store({ level, streak });
      stage.start();
    });
    // Lets the picture tool and tests play the real game while it is being made.
    if (import.meta.env.DEV) Object.assign(window, { gpAction: (steps: number, player: (s: S, pad: Pad, note: object) => void) => {
      const note = {};
      for (let k = 0; k < steps && !s.over; k++) {
        if (k % 2 === 0) player(s, pad, note);
        game.step(s, 1 / 120, pad, Math.random);
        pad.tap = pad.release = false;
        pad.keys = [];
      }
      s.noise = [];
    } });
    stage.intro();
  };
  return { default: main, css: game.css ?? '' };
}
export const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));
export const pressed = (pad: Pad): boolean => pad.tap || pad.keys.some((k) => k === 'Space' || k === 'Enter' || k === 'ArrowUp' || k === 'KeyW');
