import type { Random } from '@gp/game-sdk';

export const WIDTH = 360;
export const HEIGHT = 560;
export const LANES = 4;
export const EDGE = 30;
export const LANE = (WIDTH - EDGE * 2) / LANES;
export const CAR = { y: HEIGHT - 120, width: 36, length: 64 };
export const STEER = 340;
/** All traffic drives at the same speed, so gaps never close by themselves. */
const TRAFFIC = 150;
export const laneX = (lane: number): number => EDGE + (lane + 0.5) * LANE;

export interface Vehicle { lane: number; y: number; length: number; colour: number; passed: boolean }
export interface State { x: number; speed: number; metres: number; coins: number; lives: number; safe: number; free: number; ahead: number; cars: Vehicle[]; pickups: { lane: number; y: number }[] }

export const create = (): State => ({ x: laneX(1), speed: 260, metres: 0, coins: 0, lives: 3, safe: 0, free: 1, ahead: 500, cars: [], pickups: [] });
export const topSpeed = (metres: number): number => Math.min(660, 330 + metres * 0.11);
export const scoreOf = (s: State): number => Math.floor(s.metres) + s.coins * 10;

/** `steer` is -1 to 1. Returns what happened in this step. */
export function step(s: State, dt: number, steer: number, brake: boolean, random: Random): { coin: boolean; crash: boolean } {
  const goal = topSpeed(s.metres) * (brake ? 0.55 : 1);
  s.speed += Math.max(-420 * dt, Math.min(130 * dt, goal - s.speed));
  s.metres += (s.speed * dt) / 16;
  s.safe = Math.max(0, s.safe - dt);
  s.x = Math.max(EDGE + CAR.width / 2, Math.min(WIDTH - EDGE - CAR.width / 2, s.x + steer * STEER * dt));
  const relative = Math.max(60, s.speed - TRAFFIC) * dt;
  for (const car of s.cars) car.y += relative;
  for (const coin of s.pickups) coin.y += s.speed * dt;

  s.ahead -= relative;
  if (s.ahead <= 0) {
    // One lane stays free. It moves by one lane at most, so it can always be reached.
    const next = Math.max(0, Math.min(LANES - 1, s.free + Math.floor(random() * 3) - 1));
    const others = [...Array(LANES).keys()].filter((lane) => lane !== next && lane !== s.free);
    const crowded = Math.min(0.85, 0.5 + s.metres / 5000);
    for (const lane of others) {
      if (random() > crowded) continue;
      const length = random() < 0.2 ? 112 : 64;
      s.cars.push({ lane, y: -length - random() * 40, length, colour: Math.floor(random() * 5), passed: false });
    }
    if (s.free !== next && random() < crowded) s.cars.push({ lane: s.free, y: -64, length: 64, colour: Math.floor(random() * 5), passed: false });
    s.free = next;
    // Time to react, turned into road at the present speed.
    s.ahead = 175 + (topSpeed(s.metres) - TRAFFIC) * 0.5;
    if (random() < 0.5) s.pickups.push({ lane: next, y: -40 });
  }
  let coin = false;
  s.pickups = s.pickups.filter((p) => {
    if (Math.abs(p.y - CAR.y - CAR.length / 2) < 42 && Math.abs(laneX(p.lane) - s.x) < 34) {
      s.coins++;
      coin = true;
      return false;
    }
    return p.y < HEIGHT + 20;
  });
  let crash = false;
  if (!s.safe) {
    const hit = s.cars.find((car) => Math.abs(laneX(car.lane) - s.x) < CAR.width - 3 && car.y + car.length > CAR.y + 4 && car.y < CAR.y + CAR.length - 4);
    if (hit) {
      crash = true;
      s.lives--;
      s.safe = 2;
      s.speed = 200;
      s.cars = s.cars.filter((car) => car !== hit);
    }
  }
  s.cars = s.cars.filter((car) => car.y < HEIGHT + 20);
  return { coin, crash };
}
