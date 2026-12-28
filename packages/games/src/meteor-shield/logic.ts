import type { Random } from '@gp/game-sdk';

export const WIDTH = 440;
export const HEIGHT = 480;
export const GROUND = 440;
export const BASES = [36, 220, 404];
export const HOMES = [84, 126, 168, 272, 314, 356];
export const AMMO = 10;
export const BLAST = 38;
const ROCKET = 430;
export interface Meteor { x: number; y: number; fromX: number; vx: number; vy: number; splits: number }
export interface Rocket { x: number; y: number; fromX: number; toX: number; toY: number }
export interface Blast { x: number; y: number; age: number }
export interface State { wave: number; score: number; homes: boolean[]; ammo: number[]; meteors: Meteor[]; rockets: Rocket[]; blasts: Blast[]; left: number; next: number; pause: number; gain: number }
export type Event = 'boom' | 'kill' | 'loss' | 'cleared' | 'lost' | null;

export const countOf = (wave: number): number => Math.min(30, 6 + wave * 2);
export const speedOf = (wave: number): number => Math.min(105, 30 + wave * 5);
export const create = (): State => ({ wave: 1, score: 0, homes: HOMES.map(() => true), ammo: BASES.map(() => AMMO), meteors: [], rockets: [], blasts: [], left: countOf(1), next: 0.8, pause: 0, gain: 0 });

/** Fires from the nearest base that has a rocket left. */
export function fire(s: State, x: number, y: number): boolean {
  if (s.pause || y > GROUND - 22) return false;
  const i = BASES.map((base, n) => [s.ammo[n] ? Math.abs(base - x) : Infinity, n]).sort((a, b) => a[0] - b[0])[0];
  if (i[0] === Infinity) return false;
  s.ammo[i[1]]--;
  s.rockets.push({ x: BASES[i[1]], y: GROUND - 14, fromX: BASES[i[1]], toX: x, toY: y });
  return true;
}
/** A blast grows for half a second, then shrinks for half a second. */
export const radius = (blast: Blast): number => BLAST * Math.max(0, 1 - Math.abs(blast.age - 0.5) * 2);

function drop(s: State, x: number, y: number, splits: number, random: Random): void {
  const goals = [...HOMES.filter((_, i) => s.homes[i]), ...BASES.filter((_, i) => s.ammo[i])];
  const goal = goals[Math.floor(random() * goals.length)] ?? HOMES[0];
  const far = Math.hypot(goal - x, GROUND - y);
  const speed = speedOf(s.wave) * (0.85 + random() * 0.3);
  s.meteors.push({ x, y, fromX: x, vx: ((goal - x) / far) * speed, vy: ((GROUND - y) / far) * speed, splits });
}

export function step(s: State, dt: number, random: Random): Event {
  let event: Event = null;
  if (s.pause) {
    s.pause = Math.max(0, s.pause - dt);
    if (!s.pause) {
      s.wave++;
      s.ammo = BASES.map(() => AMMO);
      s.left = countOf(s.wave);
      s.next = 0.6;
    }
    return null;
  }
  s.next -= dt;
  if (s.left && s.next <= 0) {
    s.left--;
    s.next = (0.5 + random() * 1.5) * Math.max(0.35, 1 - s.wave * 0.05);
    drop(s, 20 + random() * (WIDTH - 40), -8, s.wave >= 3 && random() < 0.22 ? 150 + random() * 60 : 0, random);
  }
  for (const rocket of s.rockets) {
    const far = Math.hypot(rocket.toX - rocket.x, rocket.toY - rocket.y);
    const move = Math.min(far, ROCKET * dt);
    if (far > 0.5) {
      rocket.x += ((rocket.toX - rocket.x) / far) * move;
      rocket.y += ((rocket.toY - rocket.y) / far) * move;
    }
    if (far - move < 1) {
      s.blasts.push({ x: rocket.toX, y: rocket.toY, age: 0 });
      rocket.fromX = -1;
      event = 'boom';
    }
  }
  s.rockets = s.rockets.filter((rocket) => rocket.fromX >= 0);
  for (const blast of s.blasts) blast.age += dt;
  s.blasts = s.blasts.filter((blast) => blast.age < 1);
  for (const meteor of [...s.meteors]) {
    meteor.x += meteor.vx * dt;
    meteor.y += meteor.vy * dt;
    if (meteor.splits && meteor.y > meteor.splits) {
      meteor.splits = 0;
      drop(s, meteor.x, meteor.y, 0, random);
      drop(s, meteor.x, meteor.y, 0, random);
    }
  }
  s.meteors = s.meteors.filter((meteor) => {
    if (s.blasts.some((blast) => Math.hypot(blast.x - meteor.x, blast.y - meteor.y) < radius(blast) + 4)) {
      s.score += 25;
      // A hit sets off a blast of its own, so one rocket can take several meteors.
      s.blasts.push({ x: meteor.x, y: meteor.y, age: 0.15 });
      event = 'kill';
      return false;
    }
    if (meteor.y < GROUND - 6) return true;
    s.blasts.push({ x: meteor.x, y: GROUND - 6, age: 0.2 });
    HOMES.forEach((x, i) => {
      if (Math.abs(x - meteor.x) < 18) s.homes[i] = false;
    });
    BASES.forEach((x, i) => {
      if (Math.abs(x - meteor.x) < 18) s.ammo[i] = 0;
    });
    event = 'loss';
    return false;
  });
  if (!s.homes.some(Boolean)) return 'lost';
  if (!s.left && !s.meteors.length && !s.rockets.length && !s.blasts.length) {
    s.gain = s.homes.filter(Boolean).length * 100 + s.ammo.reduce((a, b) => a + b, 0) * 5;
    s.score += s.gain;
    // Every third wave one destroyed house is rebuilt.
    const lost = s.homes.indexOf(false);
    if (s.wave % 3 === 0 && lost >= 0) s.homes[lost] = true;
    s.pause = 2.4;
    return 'cleared';
  }
  return event;
}
