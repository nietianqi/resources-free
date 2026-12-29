import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base } from '../desk/desk.ts';

export const HEARTS = 3;
export interface Dot { x: number; y: number; r: number; kind: number }
/** Kind 0 is counted, the others only distract. */
export interface State extends Base { stage: number; dots: Dot[]; count: number; four: number[]; phase: 'show' | 'ask' | 'seen'; wait: number; time: number; hearts: number; picked: number; look: number }
function draw(s: State, random: Random): void {
  const count = Math.max(3, Math.min(30, 3 + Math.floor(s.stage * 0.8) + Math.floor(random() * 4)));
  const extra = s.stage > 5 ? Math.min(14, Math.floor((s.stage - 3) * 0.8)) : 0;
  const dots: Dot[] = [];
  for (let tries = 0; dots.length < count + extra && tries < 20000; tries++) {
    const r = 11 - Math.min(3, count / 12);
    const dot = { x: 18 + random() * 304, y: 18 + random() * 224, r, kind: dots.length < count ? 0 : 1 };
    if (dots.every((d) => Math.hypot(d.x - dot.x, d.y - dot.y) > r * 2 + 5)) dots.push(dot);
  }
  const gap = count > 14 ? 2 : 1;
  const from = Math.max(1, count - gap * Math.floor(random() * 4));
  const time = 0.7 + count * 0.075;
  Object.assign(s, { dots: shuffle(dots, random), count, four: [0, 1, 2, 3].map((i) => from + i * gap), phase: 'show', wait: time, time, picked: -1, look: Math.floor(random() * 4) });
  if (!s.four.includes(count)) s.four = [0, 1, 2, 3].map((i) => count + i);
}
export function make(random: Random): State {
  const s = { ...blank(), stage: 1, hearts: HEARTS } as unknown as State;
  draw(s, random);
  return s;
}
export function act(s: State, name: string): void {
  const n = Number(name.slice(1));
  if (s.phase !== 'ask' || s.four[n] === undefined) return;
  s.picked = n;
  s.phase = 'seen';
  s.wait = 1.6;
  if (s.four[n] === s.count) {
    s.score += s.count;
    s.stage++;
    s.wait = 0.8;
    s.noise.push('score');
  } else {
    s.hearts--;
    s.over = !s.hearts;
    s.noise.push('bad');
  }
}
export function tick(s: State, dt: number, random: Random): boolean {
  if (s.phase === 'ask') return false;
  s.wait -= dt;
  if (s.wait > 0) return false;
  if (s.phase === 'show') s.phase = 'ask';
  else draw(s, random);
  return true;
}
