import type { Random } from '@gp/game-sdk';

export const WIDTH = 360;
export const HEIGHT = 540;
export type EnemyKind = 'drone' | 'gunner' | 'rock';
export interface Enemy { kind: EnemyKind; x: number; y: number; hp: number; age: number; home: number; reload: number; hit: number }
export interface Shot { x: number; y: number; vx: number; vy: number }
export interface Bonus { kind: 'power' | 'life'; x: number; y: number }
export interface State {
  x: number; y: number; time: number; score: number; lives: number; power: number;
  safe: number; reload: number; spawn: number;
  enemies: Enemy[]; shots: Shot[]; bullets: Shot[]; bonuses: Bonus[];
}
export type Happening = { type: 'boom'; x: number; y: number; big: boolean } | { type: 'hurt' | 'bonus' | 'dead' };
export const RADIUS: Record<EnemyKind, number> = { drone: 15, gunner: 19, rock: 22 };
const POINTS: Record<EnemyKind, number> = { drone: 10, gunner: 30, rock: 20 };
const HP: Record<EnemyKind, number> = { drone: 1, gunner: 4, rock: 5 };
export const SPEED = 330;

export const create = (): State => ({
  x: WIDTH / 2, y: HEIGHT - 80, time: 0, score: 0, lives: 3, power: 1, safe: 1, reload: 0, spawn: 0.3,
  enemies: [], shots: [], bullets: [], bonuses: [],
});
/** Seconds between arrivals. It shrinks, but never below what one ship can handle. */
export const pace = (time: number): number => Math.max(0.45, 0.9 - time * 0.004);

/** `dx` and `dy` say how far the ship should move in this step. */
export function step(s: State, dt: number, dx: number, dy: number, random: Random): Happening[] {
  const events: Happening[] = [];
  s.time += dt;
  s.safe = Math.max(0, s.safe - dt);
  s.x = Math.max(18, Math.min(WIDTH - 18, s.x + dx));
  s.y = Math.max(HEIGHT * 0.35, Math.min(HEIGHT - 26, s.y + dy));

  s.reload -= dt;
  if (s.reload <= 0) {
    s.reload = 0.17;
    const guns = s.power === 1 ? [[0, 0]] : s.power === 2 ? [[-8, 0], [8, 0]] : [[-11, -70], [0, 0], [11, 70]];
    for (const [offset, vx] of guns) s.shots.push({ x: s.x + offset, y: s.y - 18, vx, vy: -620 });
  }
  s.spawn -= dt;
  if (s.spawn <= 0) {
    s.spawn = pace(s.time) * (0.75 + random() * 0.5);
    const roll = random();
    const kind: EnemyKind = roll < 0.18 && s.time > 6 ? 'gunner' : roll < 0.4 && s.time > 12 ? 'rock' : 'drone';
    const x = 30 + random() * (WIDTH - 60);
    s.enemies.push({ kind, x, y: -26, hp: HP[kind], age: random() * 6, home: x, reload: 1 + random(), hit: 0 });
  }
  const fast = 1 + Math.min(0.8, s.time / 190);
  for (const e of s.enemies) {
    e.age += dt;
    e.hit = Math.max(0, e.hit - dt);
    if (e.kind === 'drone') {
      e.y += 105 * fast * dt;
      e.x = Math.max(16, Math.min(WIDTH - 16, e.home + Math.sin(e.age * 2.1) * 46));
    } else if (e.kind === 'rock') e.y += 78 * fast * dt;
    else {
      e.y += (e.y < 90 + (e.home % 60) ? 90 : 16) * dt;
      e.x = Math.max(22, Math.min(WIDTH - 22, e.home + Math.sin(e.age * 1.1) * 60));
      e.reload -= dt;
      if (e.reload <= 0 && e.y > 10 && e.y < s.y - 90) {
        e.reload = 1.9 / fast;
        const far = Math.hypot(s.x - e.x, s.y - e.y);
        s.bullets.push({ x: e.x, y: e.y + 14, vx: ((s.x - e.x) / far) * 190, vy: ((s.y - e.y) / far) * 190 });
      }
    }
  }
  for (const list of [s.shots, s.bullets]) for (const shot of list) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
  }
  for (const bonus of s.bonuses) bonus.y += 95 * dt;

  for (const shot of s.shots) {
    const e = s.enemies.find((enemy) => enemy.hp > 0 && Math.hypot(enemy.x - shot.x, enemy.y - shot.y) < RADIUS[enemy.kind] + 4);
    if (!e) continue;
    shot.y = -999;
    e.hit = 0.08;
    if (--e.hp > 0) continue;
    s.score += POINTS[e.kind];
    events.push({ type: 'boom', x: e.x, y: e.y, big: e.kind !== 'drone' });
    if (e.kind !== 'drone' && random() < 0.3) s.bonuses.push({ kind: random() < 0.25 && s.lives < 5 ? 'life' : 'power', x: e.x, y: e.y });
  }
  if (!s.safe) {
    const crash = s.enemies.find((e) => e.hp > 0 && Math.hypot(e.x - s.x, e.y - s.y) < RADIUS[e.kind] + 11);
    const bullet = s.bullets.find((b) => Math.hypot(b.x - s.x, b.y - s.y) < 13);
    if (crash) crash.hp = 0;
    if (bullet) bullet.y = 9999;
    if (crash || bullet) {
      s.lives--;
      s.power = Math.max(1, s.power - 1);
      s.safe = 1.8;
      events.push({ type: s.lives ? 'hurt' : 'dead' }, { type: 'boom', x: s.x, y: s.y, big: true });
    }
  }
  s.bonuses = s.bonuses.filter((bonus) => {
    if (Math.hypot(bonus.x - s.x, bonus.y - s.y) > 30) return bonus.y < HEIGHT + 20;
    if (bonus.kind === 'life') s.lives++;
    else if (s.power < 3) s.power++;
    else s.score += 50;
    events.push({ type: 'bonus' });
    return false;
  });
  s.enemies = s.enemies.filter((e) => e.hp > 0 && e.y < HEIGHT + 30);
  s.shots = s.shots.filter((b) => b.y > -20);
  s.bullets = s.bullets.filter((b) => b.y < HEIGHT + 10 && b.x > -10 && b.x < WIDTH + 10 && b.y > -20);
  return events;
}
