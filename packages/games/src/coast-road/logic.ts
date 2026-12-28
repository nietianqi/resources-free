import type { Random } from '@gp/game-sdk';

/** Length of one strip of road in metres. */
export const SEG = 4;
export const TOP_SPEED = 62;
export const STAGE = 1200;
export const START_TIME = 40;
export const LANES = [-0.66, 0, 0.66];
export interface Car { z: number; lane: number; speed: number; colour: number }
export interface State { z: number; x: number; speed: number; time: number; stage: number; safe: number; passed: number; cars: Car[]; next: number }
export type Event = 'stage' | 'crash' | 'pass' | 'end' | null;

export const create = (): State => ({ z: 0, x: 0, speed: 0, time: START_TIME, stage: 1, safe: 0, passed: 0, cars: [], next: 160 });

const PIECE = 64;
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
/** The road is the same on every drive, so it can be learned. The first piece is straight. */
export function curveAt(strip: number): number {
  const piece = Math.floor(strip / PIECE);
  if (piece < 1) return 0;
  const strength = noise(piece) < 0.25 ? 0 : (noise(piece + 0.5) * 2 - 1) * Math.min(1, 0.55 + piece * 0.02);
  return strength * Math.sin((Math.PI * (strip - piece * PIECE)) / PIECE) ** 2;
}
export const heightAt = (strip: number): number => (Math.sin(strip * 0.047) * 9 + Math.sin(strip * 0.019) * 14) * Math.min(1, strip / 60);

/** Seconds added at a checkpoint. Later stages give less. */
export const bonusFor = (stage: number): number => Math.max(20, 27 - stage);
export const scoreOf = (s: State): number => Math.floor(s.z) + s.passed * 20;

export function step(s: State, dt: number, steer: number, braking: boolean, random: Random): Event {
  let event: Event = null;
  s.time = Math.max(0, s.time - dt);
  const off = Math.abs(s.x) > 1.05;
  if (!s.time) s.speed = Math.max(0, s.speed - 26 * dt);
  else if (braking) s.speed = Math.max(0, s.speed - 45 * dt);
  else s.speed += 17 * (1 - s.speed / TOP_SPEED) * dt + 1.2 * dt;
  s.speed = Math.min(TOP_SPEED, s.speed);
  if (off && s.speed > 18) s.speed -= 40 * dt;
  const share = s.speed / TOP_SPEED;
  s.x += steer * 2.1 * Math.min(1, share * 2) * dt;
  // The bend pushes the car outwards, much more at high speed.
  s.x -= curveAt(Math.floor(s.z / SEG)) * share * share * 1.55 * dt;
  s.x = Math.max(-1.9, Math.min(1.9, s.x));
  const before = s.z;
  s.z += s.speed * dt;
  s.safe = Math.max(0, s.safe - dt);
  if (Math.floor(s.z / STAGE) > Math.floor(before / STAGE)) {
    s.time += bonusFor(s.stage);
    s.stage++;
    event = 'stage';
  }
  while (s.next < s.z + 300) {
    s.cars.push({ z: s.next + 40, lane: Math.floor(random() * 3), speed: 20 + random() * 14, colour: Math.floor(random() * 4) });
    s.next += Math.max(38, 80 - s.stage * 4) + random() * 40;
  }
  for (const car of s.cars) {
    const gap = car.z - s.z;
    car.z += car.speed * dt;
    const now = car.z - s.z;
    if (gap >= 0 && now < 0) {
      s.passed++;
      event ??= 'pass';
    }
    if (!s.safe && now > -3 && now < 4.5 && Math.abs(LANES[car.lane] - s.x) < 0.42) {
      s.speed = Math.min(s.speed, car.speed * 0.4);
      s.safe = 1.5;
      event = 'crash';
    }
  }
  s.cars = s.cars.filter((car) => car.z > s.z - 12);
  return !s.time && s.speed <= 0 ? 'end' : event;
}
