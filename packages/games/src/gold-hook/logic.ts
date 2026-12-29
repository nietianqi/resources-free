import type { Random, SoundName } from '@gp/game-sdk';
import { pressed, type Pad } from '../action/action.ts';

export const [W, H, HX, HY, TIME] = [420, 560, 210, 104, 60];
export type Kind = 'small' | 'middle' | 'big' | 'stone' | 'rock' | 'gem' | 'bag';
/** Value, size and how fast the hook comes back with it. */
export const THINGS: Record<Kind, { value: number; r: number; pull: number }> = {
  small: { value: 50, r: 13, pull: 270 }, middle: { value: 120, r: 21, pull: 170 }, big: { value: 400, r: 34, pull: 82 },
  stone: { value: 10, r: 17, pull: 150 }, rock: { value: 25, r: 29, pull: 78 }, gem: { value: 500, r: 11, pull: 320 }, bag: { value: 0, r: 17, pull: 200 },
};
export interface Thing { x: number; y: number; kind: Kind }
export interface State { score: number; over: boolean; noise: SoundName[]; stage: number; goal: number; time: number; swing: number; angle: number; mode: 'swing' | 'out' | 'back'; far: number; got: Thing | null; things: Thing[]; wait: number; pop: { text: string; age: number } | null }
/** Money that is needed at the end of each stage. */
export const goalOf = (stage: number): number => 350 + (stage - 1) * 560 + (stage - 1) * (stage - 2) * 45;
function dig(s: State, random: Random): void {
  s.stage++;
  s.goal = goalOf(s.stage);
  Object.assign(s, { time: TIME, mode: 'swing', far: 34, got: null, swing: 0, things: [] });
  const more = Math.min(4, Math.floor(s.stage / 2));
  const list: Kind[] = [...Array(5).fill('small'), ...Array(3 + (s.stage % 2)).fill('middle'), 'big', ...(s.stage > 2 ? ['big'] : []), ...Array(2 + more).fill('stone'), ...Array(1 + (more >> 1)).fill('rock'), ...Array(s.stage > 1 ? 1 + (s.stage > 4 ? 1 : 0) : 0).fill('gem'), 'bag'] as Kind[];
  for (const kind of list.sort((a, b) => THINGS[b].r - THINGS[a].r)) for (let k = 0; k < 200; k++) {
    const { r } = THINGS[kind];
    // Valuable things lie deeper.
    const top = kind === 'big' || kind === 'gem' ? 360 : kind === 'middle' ? 270 : 205;
    const [x, y] = [r + 12 + random() * (W - 2 * r - 24), top + random() * (H - top - r - 12)];
    if (s.things.some((t) => Math.hypot(t.x - x, t.y - y) < r + THINGS[t.kind].r + 7)) continue;
    s.things.push({ x, y, kind });
    break;
  }
}
export function make(random: Random): State {
  const s = { score: 0, over: false, noise: [], stage: 0, angle: 0, wait: 0, pop: null } as unknown as State;
  dig(s, random);
  return s;
}
export const hook = (s: State): [number, number] => [HX + Math.sin(s.angle) * s.far, HY + Math.cos(s.angle) * s.far];
export function step(s: State, dt: number, pad: Pad, random: Random): void {
  if (s.pop && (s.pop.age += dt) > 0.9) s.pop = null;
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait <= 0) dig(s, random);
    return;
  }
  s.time = Math.max(0, s.time - dt);
  if (s.mode === 'swing') {
    s.swing += dt;
    s.angle = Math.sin(s.swing * 1.75) * 1.28;
    if (pressed(pad) || pad.keys.includes('ArrowDown') || pad.keys.includes('KeyS')) {
      s.mode = 'out';
      s.noise.push('move');
    }
  } else if (s.mode === 'out') {
    s.far += 340 * dt;
    const [x, y] = hook(s);
    const i = s.things.findIndex((t) => Math.hypot(t.x - x, t.y - y) < THINGS[t.kind].r + 8);
    if (i >= 0) {
      [s.got] = s.things.splice(i, 1);
      s.mode = 'back';
      s.noise.push('tap');
    } else if (x < 6 || x > W - 6 || y > H - 6) s.mode = 'back';
  } else {
    s.far -= (s.got ? THINGS[s.got.kind].pull : 420) * dt;
    if (s.far <= 34) {
      s.far = 34;
      s.mode = 'swing';
      if (s.got) {
        const value = s.got.kind === 'bag' ? 20 + Math.floor(random() * 25) * 20 : THINGS[s.got.kind].value;
        s.score += value;
        s.pop = { text: `+${value}`, age: 0 };
        s.noise.push(value >= 200 ? 'bonus' : 'score');
        s.got = null;
      }
    }
  }
  const empty = !s.things.length && s.mode === 'swing';
  if (s.time > 0 && !empty) return;
  if (s.score >= s.goal) {
    s.wait = 1.4;
    s.noise.push('win');
  } else s.over = true;
}
