export const WIDTH = 440;
export const HEIGHT = 520;
export const ROAD = 31;
export const LAPS = 5;
export const POINTS = 240;
export type TrackName = 'easy' | 'medium' | 'hard';
type Point = [number, number];

const CORNERS: Record<TrackName, Point[]> = {
  easy: [[220, 455], [350, 440], [388, 330], [370, 170], [300, 70], [160, 62], [68, 140], [55, 310], [95, 430]],
  medium: [[200, 465], [345, 462], [392, 370], [330, 285], [280, 215], [370, 135], [320, 55], [180, 58], [70, 95], [62, 215], [145, 285], [60, 370], [90, 455]],
  hard: [[180, 472], [300, 470], [392, 430], [382, 335], [285, 335], [250, 265], [330, 215], [392, 130], [320, 50], [215, 62], [190, 150], [120, 170], [58, 90], [48, 220], [130, 275], [150, 355], [60, 385], [80, 462]],
};
/** Smooth closed line through the corners, cut into equal steps. */
function line(corners: Point[]): Point[] {
  const fine: Point[] = [];
  const n = corners.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => corners[(i + k + n) % n]);
    for (let k = 0; k < 40; k++) {
      const u = k / 40;
      fine.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3)) as Point);
    }
  }
  const lengths = fine.map((p, i) => Math.hypot(p[0] - fine[(i + 1) % fine.length][0], p[1] - fine[(i + 1) % fine.length][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const out: Point[] = [];
  let i = 0;
  let gone = 0;
  for (let k = 0; k < POINTS; k++) {
    const want = (k * total) / POINTS;
    while (gone + lengths[i] < want) gone += lengths[i++];
    const f = (want - gone) / lengths[i];
    const [p, q] = [fine[i], fine[(i + 1) % fine.length]];
    out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
  }
  return out;
}
export const TRACKS = Object.fromEntries(Object.entries(CORNERS).map(([name, c]) => [name, line(c)])) as Record<TrackName, Point[]>;

export interface Racer { x: number; y: number; a: number; vx: number; vy: number; at: number; lap: number; done: number; top: number; side: number }
export interface State { track: TrackName; time: number; wait: number; cars: Racer[] }
export type Event = 'go' | 'lap' | 'bump' | 'finish' | null;

const angle = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const heading = (points: Point[], i: number) => {
  const [p, q] = [points[i % POINTS], points[(i + 1) % POINTS]];
  return Math.atan2(q[1] - p[1], q[0] - p[0]);
};
export function create(track: TrackName): State {
  const points = TRACKS[track];
  const cars = [0, 1, 2, 3].map((i): Racer => {
    // The grid stands behind the line. The player starts last.
    const at = POINTS - 4 - (3 - i) * 5;
    const a = heading(points, at);
    const side = i % 2 ? 11 : -11;
    return { x: points[at][0] - Math.sin(a) * side, y: points[at][1] + Math.cos(a) * side, a, vx: 0, vy: 0, at, lap: -1, done: 0, top: [150, 158, 165, 176][3 - i], side: side * 0.7 };
  });
  return { track, time: 0, wait: 2.4, cars };
}
/** Car 0 belongs to the player. */
export const place = (s: State): number => {
  const far = (c: Racer) => (c.done ? 1e6 - c.done : c.lap * POINTS + c.at);
  return 1 + s.cars.filter((c) => far(c) > far(s.cars[0])).length;
};

export function step(s: State, dt: number, steer: number, braking: boolean): Event {
  if (s.wait > 0) {
    s.wait -= dt;
    return s.wait <= 0 ? 'go' : null;
  }
  s.time += dt;
  const points = TRACKS[s.track];
  let event: Event = null;
  s.cars.forEach((car, i) => {
    const mine = i === 0;
    let speed = Math.hypot(car.vx, car.vy);
    let turn = steer;
    let brake = braking;
    if (!mine) {
      const look = (car.at + 7 + Math.floor(speed / 28)) % POINTS;
      const a = heading(points, look);
      turn = Math.max(-1, Math.min(1, angle(car.a, Math.atan2(points[look][1] + Math.cos(a) * car.side - car.y, points[look][0] - Math.sin(a) * car.side - car.x)) * 4));
      brake = Math.abs(angle(car.a, heading(points, (car.at + 14) % POINTS))) > 0.95 && speed > car.top * 0.72;
    }
    if (car.done) brake = mine;
    const off = Math.hypot(points[car.at][0] - car.x, points[car.at][1] - car.y) > ROAD;
    const top = off ? 62 : mine ? 178 : car.top;
    const push = brake ? -230 : speed < top ? 135 * (1 - speed / (top * 1.15)) + 10 : -190;
    car.a += turn * 3.5 * Math.min(1, speed / 55) * dt;
    const [cos, sin] = [Math.cos(car.a), Math.sin(car.a)];
    let ahead = car.vx * cos + car.vy * sin;
    let slide = -car.vx * sin + car.vy * cos;
    ahead = Math.max(0, ahead + push * dt);
    // Tyres hold less at speed, so a fast car drifts.
    slide *= Math.exp(-(brake ? 3.2 : 5.2) * dt);
    car.vx = ahead * cos - slide * sin;
    car.vy = ahead * sin + slide * cos;
    car.x = Math.max(8, Math.min(WIDTH - 8, car.x + car.vx * dt));
    car.y = Math.max(8, Math.min(HEIGHT - 8, car.y + car.vy * dt));
    speed = ahead;
    // Progress only counts along the road. Cutting across the grass does not help.
    let best = car.at;
    let near = Infinity;
    for (let k = -6; k <= 8; k++) {
      const n = (car.at + k + POINTS) % POINTS;
      const d = Math.hypot(points[n][0] - car.x, points[n][1] - car.y);
      if (d < near) [near, best] = [d, n];
    }
    if (car.at > POINTS * 0.8 && best < POINTS * 0.2) {
      car.lap++;
      if (car.lap === LAPS && !car.done) {
        car.done = s.time;
        if (mine) event = 'finish';
      } else if (mine && car.lap > 0 && !car.done) event = 'lap';
    } else if (car.at < POINTS * 0.2 && best > POINTS * 0.8) car.lap--;
    car.at = best;
  });
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const [a, b] = [s.cars[i], s.cars[j]];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    if (d >= 17) continue;
    const [nx, ny] = [(b.x - a.x) / d, (b.y - a.y) / d];
    const over = (17 - d) / 2;
    a.x -= nx * over;
    a.y -= ny * over;
    b.x += nx * over;
    b.y += ny * over;
    const hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (hit <= 0) continue;
    a.vx -= nx * hit * 0.7;
    a.vy -= ny * hit * 0.7;
    b.vx += nx * hit * 0.7;
    b.vy += ny * hit * 0.7;
    if (i === 0 && hit > 25) event ??= 'bump';
  }
  return event;
}
