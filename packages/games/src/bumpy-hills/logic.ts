/** Units are pixels, y points down. 20 pixels are one metre. */
export const METRE = 20;
export const WHEEL = 13;
export const TANK = 100;
const GRAVITY = 620;
const AXLES = [-28, 28];
const AXLE_Y = 14;
const SPRING = 950;
const DAMPING = 30;
const LEVER = 52;
export interface State { x: number; y: number; vx: number; vy: number; a: number; va: number; spin: number; fuel: number; far: number; cans: number; flips: number; turned: number; stuck: number }
export type Event = 'can' | 'flip' | 'crash' | 'empty' | null;

/** Height of the ground. Hills grow with the distance. The first metres are flat. */
export function ground(x: number): number {
  const grow = Math.min(1, Math.max(0, (x - 260) / 11000)) * 0.7 + 0.35;
  const ease = Math.min(1, Math.max(0, (x - 260) / 500));
  return 330 - ease * grow * (Math.sin(x / 215) * 100 + Math.sin(x / 88 + 1.3) * 32 + Math.sin(x / 611) * 90);
}
export const slope = (x: number): number => (ground(x + 2) - ground(x - 2)) / 4;
/** Fuel cans stand farther and farther apart. */
export const canAt = (n: number): number => 1300 + n * 1250 + n * n * 45;

export const create = (): State => ({ x: 80, y: 330 - WHEEL - AXLE_Y, vx: 0, vy: 0, a: 0, va: 0, spin: 0, fuel: TANK, far: 0, cans: 0, flips: 0, turned: 0, stuck: 0 });
export const metres = (s: State): number => Math.max(0, Math.floor(s.far / METRE));
export const scoreOf = (s: State): number => metres(s) + s.flips * 25;

const at = (s: State, dx: number, dy: number) => ({ x: s.x + dx * Math.cos(s.a) - dy * Math.sin(s.a), y: s.y + dx * Math.sin(s.a) + dy * Math.cos(s.a) });
export const wheels = (s: State) => AXLES.map((dx) => at(s, dx, AXLE_Y));
export const head = (s: State) => at(s, -4, -29);

/** drive is 1 for the gas pedal, -1 for the brake and reverse gear. */
export function step(s: State, dt: number, drive: number): Event {
  let event: Event = null;
  if (s.fuel <= 0) drive = 0;
  let fx = 0;
  let fy = GRAVITY;
  let torque = 0;
  let touching = 0;
  for (const wheel of wheels(s)) {
    const m = slope(wheel.x);
    const size = Math.hypot(1, m);
    const [nx, ny] = [m / size, -1 / size];
    // Distance from the wheel to the ground along the slope's normal.
    const depth = WHEEL - (ground(wheel.x) - wheel.y) / size;
    if (depth <= 0) continue;
    touching++;
    const [rx, ry] = [wheel.x - s.x, wheel.y - s.y];
    const [vx, vy] = [s.vx - s.va * ry, s.vy + s.va * rx];
    const push = Math.max(0, SPRING * Math.min(depth, 16) - DAMPING * (vx * nx + vy * ny));
    const along = vx * -ny + vy * nx;
    let pull = drive > 0 ? 400 * (1 - along / 430) : drive < 0 ? (along > 0 ? -520 : -230 * (1 + along / 150)) : -along * 0.35;
    // Grip has a limit, so a steep wall cannot be climbed from a standstill.
    pull = Math.max(-push * 1.15, Math.min(push * 1.15, pull));
    const [px, py] = [nx * push - ny * pull, ny * push + nx * pull];
    fx += px;
    fy += py;
    // The lever of the drive is shortened, which keeps the truck from tipping over by itself.
    torque += rx * ny * push - ry * nx * push + pull * LEVER * -1;
  }
  s.vx += fx * dt;
  s.vy += fy * dt;
  s.va += (torque / 1300) * dt;
  if (!touching) s.va -= drive * 4.6 * dt;
  s.va *= 1 - (touching ? 2.2 : 0.5) * dt;
  s.x = Math.max(30, s.x + s.vx * dt);
  s.y += s.vy * dt;
  s.a += s.va * dt;
  s.spin += (touching ? s.vx / WHEEL : drive * 22) * dt;
  s.fuel = Math.max(0, s.fuel - (drive ? 3.4 : 1.4) * dt);
  s.far = Math.max(s.far, s.x - 80);
  if (touching) {
    // A full turn in the air counts once the truck is back on its wheels.
    const turns = Math.round(Math.abs(s.a - s.turned) / (Math.PI * 2));
    if (turns) {
      s.flips += turns;
      event = 'flip';
    }
    s.turned = Math.round(s.a / (Math.PI * 2)) * Math.PI * 2;
  }
  if (Math.abs(s.x - canAt(s.cans)) < 42) {
    s.cans++;
    s.fuel = TANK;
    event = 'can';
  } else if (s.x > canAt(s.cans) + 42) s.cans++;
  const top = head(s);
  if (top.y + 7 > ground(top.x)) return 'crash';
  s.stuck = s.fuel <= 0 && Math.abs(s.vx) < 8 ? s.stuck + dt : 0;
  return s.stuck > 1 ? 'empty' : event;
}
