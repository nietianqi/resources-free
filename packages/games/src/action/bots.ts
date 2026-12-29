/* Simple players for tests and pictures. No game imports this file. */
import { under } from '../zigzag-path/logic.ts';
import { blast, free, id } from '../bomb-maze/logic.ts';
import { floor } from '../moon-landing/logic.ts';
import { THINGS } from '../gold-hook/logic.ts';
import { choose } from '../light-trails/logic.ts';
import { plan } from '../curling/logic.ts';
import { gap } from '../pin-wheel/logic.ts';
import { start, top } from '../tank-duel/logic.ts';
import type { Pad } from './action.ts';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Bot = (s: any, pad: Pad, note: any) => void;

export const BOTS: Record<string, Bot> = {
  'bird-gaps'(s, pad) {
    const g = s.gates.find((v: { x: number }) => v.x + 58 > 86);
    if (s.y > g.y + Math.sin(g.age * 1.7) * g.swing + g.gap * 0.2 && s.vy > -100) pad.keys.push('Space');
  },
  'rope-swing'(s, pad) {
    if (s.rope) pad.fire = !(s.x > s.rope.hook.x + s.rope.length * 0.52 || (s.x > s.rope.hook.x + 15 && s.vy < -170));
    else pad.fire = s.vy > -30 && s.hooks.some((p: { x: number; y: number }) => p.x > s.x + 20 && Math.hypot(p.x - s.x, p.y - s.y) < 240);
  },
  'space-rocks'(s, pad) {
    let [best, least] = [null as null | { x: number; y: number; vx: number; vy: number }, 1e9];
    for (const r of s.rocks) {
      const dx = ((r.x - s.x + 720) % 480) - 240;
      const dy = ((r.y - s.y + 720) % 480) - 240;
      const t = Math.hypot(dx, dy) / 420;
      const d = Math.hypot(dx, dy) - r.size * 12;
      if (d < least) [best, least] = [{ x: dx + r.vx * t, y: dy + r.vy * t, vx: r.vx, vy: r.vy }, d];
    }
    if (!best) return;
    const off = Math.atan2(best.y, best.x) - s.a;
    const turn = Math.atan2(Math.sin(off), Math.cos(off));
    pad.left = turn < -0.06;
    pad.right = turn > 0.06;
  },
  'paddle-duel'(s, pad) {
    const room = 342;
    const far = s.x - 9 + s.vx * ((491 - s.y) / s.vy);
    const at = ((far % (2 * room)) + 2 * room) % (2 * room);
    pad.held = true;
    pad.x = s.vy > 0 ? 9 + (at > room ? 2 * room - at : at) + (s.foe > 180 ? 32 : -32) : 180;
  },
  'gem-columns'(s, pad, note) {
    // Tries every column and order, and takes the one that clears most and stays lowest.
    if (!s.piece.gems.length || s.wait > 0) return;
    const at = (c: number[], x: number, y: number) => (x < 0 || x > 5 || y < 0 || y > 12 ? 0 : c[y * 6 + x]);
    if (note.gems !== s.next) {
      note.gems = s.next;
      let best = -1e9;
      for (let x = 0; x < 6; x++) {
        let top = 0;
        while (top < 13 && !s.cells[top * 6 + x]) top++;
        for (let turn = 0; turn < 3; turn++) {
          const gems = [0, 1, 2].map((k) => s.piece.gems[(k - turn + 3) % 3]);
          const c = [...s.cells];
          gems.forEach((v: number, k: number) => top - 3 + k >= 0 && (c[(top - 3 + k) * 6 + x] = v));
          let value = top * 3 - (top < 5 ? 60 : 0);
          for (let i = 0; i < 78; i++) if (c[i]) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
            const [px, py] = [i % 6, Math.floor(i / 6)];
            if (at(c, px + a, py + b) === c[i]) value += at(c, px + 2 * a, py + 2 * b) === c[i] ? 40 : 2;
          }
          if (value > best) [best, note.x, note.turn] = [value, x, turn];
        }
      }
    }
    if (note.turn > 0) {
      note.turn--;
      pad.keys.push('ArrowUp');
    } else if (s.piece.x !== note.x) {
      if (s.repeat === 0) pad[s.piece.x < note.x ? 'right' : 'left'] = true;
      else pad.left = pad.right = false;
    } else {
      pad.left = pad.right = false;
      if (s.piece.y > 0) pad.keys.push('Space');
    }
  },
  'penalty-kick'(s, pad) {
    if (s.phase === 'side' && Math.abs(Math.abs(s.side) - 0.7) < 0.05) pad.keys.push('Space');
    if (s.phase === 'height' && Math.abs(s.height - 0.66) < 0.05) pad.keys.push('Space');
  },
  'hoop-shots'(s, pad, note) {
    if (s.fly) {
      note.t = 0;
      pad.held = false;
      return;
    }
    // Looks for a throw that comes down in the middle of the ring.
    note.t = (note.t ?? 0) + 1;
    if (note.t < 14) return;
    const vy = -Math.sqrt(1800 * (s.y - s.hoop.y + 95));
    const time = (-vy + Math.sqrt(vy * vy - 1800 * (s.y - s.hoop.y))) / 900;
    const vx = (s.hoop.x + Math.sin((s.age + time) * 1.5) * s.hoop.swing - s.x) / time;
    Object.assign(pad, { held: note.t < 20, release: note.t === 20, x0: s.x, y0: s.y, x: s.x - vx / 8.6, y: s.y - vy / 8.6 });
    if (note.t === 20) s.aim = [vx / 8.6, vy / 8.6];
  },
  archery(s, pad) {
    pad.fire = false;
    if (s.fly || s.wait > 0) return;
    const wind = s.shot < 3 ? 0 : s.shot < 7 ? 26 : 44;
    pad.left = s.x > 200 - s.wind * wind + 2;
    pad.right = s.x < 200 - s.wind * wind - 2;
    pad.up = s.y > 202;
    pad.down = s.y < 198;
    pad.fire = s.draw < 1.4 && !pad.left && !pad.right && !pad.up && !pad.down;
    if (s.draw > 0 && s.draw < 1.4) pad.fire = true;
  },
  darts(s, pad) {
    if (s.fly || s.wait > 0) return;
    const angle = (n: number) => ([20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5].indexOf(n) * Math.PI) / 10;
    // Triple twenty while there is room, then a single field that fits.
    const [n, far] = s.left > 62 ? [20, 91] : s.left > 20 ? [Math.min(20, s.left - 1), 125] : [s.left, 125];
    const [x, y] = [200 + Math.sin(angle(n)) * far, 205 - Math.cos(angle(n)) * far];
    pad.left = s.x > x + 2;
    pad.right = s.x < x - 2;
    pad.up = s.y > y + 2;
    pad.down = s.y < y - 2;
    if (!pad.left && !pad.right && !pad.up && !pad.down && Math.cos(s.clock * 3.6) < -0.9) pad.keys.push('Space');
  },
  bowling(s, pad) {
    const on = s.pins.filter((p: { down: boolean }) => !p.down);
    if (s.phase === 'place') {
      const x = on.length === 10 ? 192 : on.length ? on[0].hx : 180;
      pad.left = s.x > x + 1.5;
      pad.right = s.x < x - 1.5;
      if (!pad.left && !pad.right) pad.keys.push('Space');
    } else if (s.phase === 'aim' && Math.abs(Math.sin(s.clock * 2.3)) < 0.06) pad.keys.push('Space');
  },
  'pool-table'(s, pad, note) {
    // Looks for the straightest shot of a ball into a hole.
    if (s.moving) {
      note.t = 0;
      return;
    }
    note.t = (note.t ?? 0) + 1;
    const white = s.balls[0];
    if (note.t === 1) {
      let best = 9;
      [note.a, note.p] = [Math.random() * 6.28, 0.6];
      const clear = (ax: number, ay: number, bx: number, by: number, skip: unknown[]) => s.balls.every((b: { in: boolean; x: number; y: number }) => {
        if (b.in || skip.includes(b)) return true;
        const l = Math.hypot(bx - ax, by - ay);
        const t = Math.max(0, Math.min(l, ((b.x - ax) * (bx - ax) + (b.y - ay) * (by - ay)) / l));
        return Math.hypot(ax + ((bx - ax) * t) / l - b.x, ay + ((by - ay) * t) / l - b.y) > 20.5;
      });
      for (const b of s.balls) if (b.n && !b.in) for (const [hx, hy] of [[34, 34], [326, 34], [28, 320], [332, 320], [34, 606], [326, 606]]) {
        const l = Math.hypot(hx - b.x, hy - b.y);
        const [gx, gy] = [b.x - ((hx - b.x) / l) * 21, b.y - ((hy - b.y) / l) * 21];
        const a = Math.atan2(gy - white.y, gx - white.x);
        const off = Math.abs(Math.atan2(Math.sin(a - Math.atan2(hy - b.y, hx - b.x)), Math.cos(a - Math.atan2(hy - b.y, hx - b.x))));
        const value = off + l / 900;
        if (off < 1.2 && value < best && clear(white.x, white.y, gx, gy, [white, b]) && clear(b.x, b.y, hx, hy, [white, b])) [best, note.a, note.p] = [value, a, Math.min(0.85, 0.3 + l / 1200 + Math.hypot(gx - white.x, gy - white.y) / 1500 + off * 0.2)];
      }
    }
    const far = 14 + note.p * 170;
    if (note.t < 40) Object.assign(pad, { held: true, x0: 200, y0: 300, x: 200 - Math.cos(note.a) * far, y: 300 - Math.sin(note.a) * far });
    else if (note.t === 40) Object.assign(pad, { held: false, release: true });
  },
  pinball(s, pad) {
    const low = s.y > 478 && s.y < 535 && s.vy > -50;
    pad.left = low && s.x > 112 && s.x < 180;
    pad.right = low && s.x < 248 && s.x >= 180;
  },
  'moon-landing'(s, pad) {
    if (s.wait > 0) return;
    const b = [...s.bases].sort((p, q) => Math.abs((p.from + p.to) / 2 - s.x) - Math.abs((q.from + q.to) / 2 - s.x))[0];
    const goal = (b.from + b.to) / 2;
    const vx = Math.max(-45, Math.min(45, (goal - s.x) * 0.55));
    const near = Math.abs(goal - s.x) < 14;
    const high = b.y - s.y;
    const lean = Math.max(-0.5, Math.min(0.5, (vx - s.vx) * 0.03));
    pad.left = s.a > lean + 0.03 && !(high < 45 && Math.abs(s.a) < 0.05);
    pad.right = s.a < lean - 0.03 && !(high < 45 && Math.abs(s.a) < 0.05);
    pad.up = s.vy > (near ? Math.min(75, 22 + high * 0.28) : floor(s.ground, s.x) - s.y < 150 ? -5 : 30);
  },
  'cloud-hopper'(s, pad, note) {
    // Picks the highest firm step that this jump still reaches.
    const peak = s.y + (s.vy > 0 ? (s.vy * s.vy) / 2000 : 0);
    const list = s.steps.filter((p: { kind: string; y: number; gone: number }) => p.kind !== 'weak' && p.y + 25 < peak && p.y > s.top + 12);
    const crow = (p: { x: number; y: number }) => s.crows.some((c: { y: number; from: number }) => c.y > p.y - 20 && c.y < p.y + 130 && Math.abs(180 + Math.sin(s.age * 0.9 + c.from) * 140 - p.x) < 60);
    const value = (p: { x: number; y: number }) => p.y - Math.abs(p.x - s.x) * 0.25 - (crow(p) ? 200 : 0);
    if (s.vy > 0 || !note.to || note.to.y + 17 > s.y) note.to = list.sort((a: { x: number; y: number }, b: { x: number; y: number }) => value(b) - value(a))[0] ?? note.to;
    pad.held = true;
    pad.x = note.to?.x ?? 180;
  },
  'fruit-basket'(s, pad) {
    const d = s.drops.filter((v: { kind: number; y: number }) => v.kind < 30 && v.y < 478).sort((a: { y: number }, b: { y: number }) => b.y - a.y)[0];
    const nest = s.drops.find((v: { kind: number; y: number }) => v.kind === 30 && v.y > 400 && v.y < 478);
    pad.held = true;
    pad.x = d ? d.x : 190;
    if (nest && Math.abs(nest.x - pad.x) < 75 && (!d || d.y < nest.y)) pad.x = nest.x + (nest.x > 190 ? -85 : 85);
  },
  'fruit-slice'(s, pad, note) {
    note.t = (note.t ?? 0) + 1;
    if (note.t % 12 === 1) {
      const f = s.list.find((v: { kind: number; cut: number; y: number; vy: number; x: number }) => v.kind !== 99 && !v.cut && v.y < 420 && v.vy > -260 && !s.list.some((b: { kind: number; x: number; y: number }) => b.kind === 99 && Math.hypot(b.x - v.x, b.y - v.y) < 85));
      note.f = f;
      if (f) Object.assign(pad, { held: true, tap: true, x: f.x - 38, y: f.y - 10, x0: f.x - 38, y0: f.y - 10 });
    } else if (note.f && note.t % 12 < 8) pad.x += 13;
    else if (pad.held) Object.assign(pad, { held: false, release: true });
  },
  'pin-wheel'(s, pad) {
    if (s.fly || s.wait > 0) return;
    const at = Math.PI / 2 - s.angle;
    const clear = Math.min(...s.arrows.map((a: number) => gap(a, at)), 9);
    if (clear > 0.36 && (s.apples.some((a: number) => gap(a, at) < 0.12) || s.clock % 1 > 0.7)) pad.keys.push('Space');
  },
  'gold-hook'(s, pad) {
    if (s.mode !== 'swing' || s.wait > 0) return;
    const best = [...s.things].filter((t) => t.kind !== 'stone' && t.kind !== 'rock').map((t) => {
      const d = Math.hypot(t.x - 210, t.y - 104);
      return { t, value: (THINGS[t.kind as 'gem'].value || 260) / (d / 340 + d / THINGS[t.kind as 'gem'].pull + 1) };
    }).sort((a, b) => b.value - a.value)[0]?.t ?? s.things[0];
    if (best && Math.abs(Math.atan2(best.x - 210, best.y - 104) - s.angle) < 0.03) pad.keys.push('Space');
  },
  'bomb-maze'(s, pad) {
    // Runs from places that will burn, lays bombs next to crates and foes when there is a way out.
    pad.left = pad.right = pad.up = pad.down = false;
    if (s.wait > 0 || s.me.x !== s.me.tx || s.me.y !== s.me.ty) return;
    const hot = new Set<number>([...s.fires.keys(), ...s.bombs.flatMap((b: { x: number; y: number }) => blast(s, b.x, b.y))]);
    const foe = (i: number) => s.foes.some((f: { x: number; y: number; tx: number; ty: number }) => Math.min(Math.abs(f.x - (i % 11)) + Math.abs(f.y - Math.floor(i / 11)), Math.abs(f.tx - (i % 11)) + Math.abs(f.ty - Math.floor(i / 11))) < 1.6);
    const search = (want: (i: number, far: number) => boolean, bad: (i: number) => boolean) => {
      const from = id(s.me.x, s.me.y);
      const way = new Map([[from, [0, 0, 0]]]);
      for (const [i, [dx, dy, far]] of way) {
        if (want(i, far)) return [dx, dy, far];
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const n = id((i % 11) + a, Math.floor(i / 11) + b);
          if (!way.has(n) && free(s, n % 11, Math.floor(n / 11)) && !bad(n)) way.set(n, far ? [dx, dy, far + 1] : [a, b, 1]);
        }
      }
      return null;
    };
    const go = (v: number[] | null) => {
      if (!v) return;
      pad.right = v[0] > 0;
      pad.left = v[0] < 0;
      pad.down = v[1] > 0;
      pad.up = v[1] < 0;
    };
    const here = id(s.me.x, s.me.y);
    if (hot.has(here)) return go(search((i) => !hot.has(i) && !foe(i), (i) => s.fires.has(i) || foe(i)) ?? search((i) => !hot.has(i), (i) => s.fires.has(i)));
    const door = [...s.gifts].find(([, v]) => v === 'door')?.[0] ?? -1;
    const gift = search((i) => !s.map[i] && s.gifts.has(i) && (i !== door || !s.foes.length), (i) => hot.has(i) || foe(i));
    if (gift) return go(gift);
    const reach = (i: number) => blast(s, i % 11, Math.floor(i / 11));
    const good = (i: number) => reach(i).some((c) => s.map[c] === 2 || s.foes.some((f: { x: number; y: number }) => id(Math.round(f.x), Math.round(f.y)) === c));
    const flee = (i: number) => {
      const burn = new Set(reach(i));
      const seen = new Set([i]);
      for (const c of seen) {
        if (!burn.has(c) && !foe(c)) return true;
        for (const d of [1, -1, 11, -11]) if (free(s, (c + d) % 11, Math.floor((c + d) / 11)) && !foe(c + d)) seen.add(c + d);
      }
      return false;
    };
    if (!s.bombs.length && good(here) && flee(here)) return void pad.keys.push('Space');
    if (foe(here)) return go(search((i, far) => far > 0 && !foe(i) && !hot.has(i), (i) => hot.has(i)));
    if (!s.bombs.length) go(search((i) => good(i) && flee(i) && !foe(i), (i) => hot.has(i) || foe(i)));
  },
  'tank-duel'(s, pad, note) {
    if (s.turn || s.ball || s.wait > 0) {
      note.t = 0;
      return;
    }
    note.t = (note.t ?? 0) + 1;
    if (note.t === 1) {
      let best = 1e9;
      for (const angle of [0.7, 0.9, 1.1]) for (let power = 160; power < 465; power += 5) {
        const b = start(s, s.tanks[0], angle, power);
        for (let k = 0; k < 900 && b.y < top(s, b.x) && Math.hypot(b.x - s.tanks[1].x, b.y - top(s, s.tanks[1].x) + 9) > 15; k++) {
          b.vx += s.wind * 5 / 60;
          b.vy += 190 / 60;
          b.x += b.vx / 60;
          b.y += b.vy / 60;
        }
        const miss = Math.abs(b.x - s.tanks[1].x);
        if (miss < best) [best, note.a, note.p] = [miss, angle, power];
      }
    }
    const far = 12 + (note.p - 150) / 1.55;
    if (note.t < 40) Object.assign(pad, { held: true, x0: 300, y0: 200, x: 300 - Math.cos(note.a) * far, y: 200 + Math.sin(note.a) * far });
    else if (note.t === 40) Object.assign(pad, { held: false, release: true });
  },
  'piano-keys'(s, pad) {
    const k = s.keys.find((v: { hit: number }) => !v.hit);
    if (k && !s.end && k.y > 190) Object.assign(pad, { tap: true, x: k.lane * 90 + 45, y: k.y + 75 });
  },
  'fruit-merge'(s, pad, note) {
    // Puts a fruit on the same kind, otherwise on the lowest place.
    if (s.wait > 0 || s.end) return;
    note.t = (note.t ?? 0) + 1;
    if (note.t < 12) return;
    note.t = 0;
    const size = [13, 18, 24, 29, 35, 42, 50, 58, 67, 77, 89];
    let [best, x] = [-1e9, 180];
    for (let c = 28; c <= 332; c += 8) {
      let [y, hit] = [546, null as null | { kind: number }];
      for (const b of s.balls) {
        const reach = size[b.kind] + size[s.now];
        if (Math.abs(b.x - c) < reach) {
          const at = b.y - Math.sqrt(reach * reach - (b.x - c) ** 2);
          if (at < y) [y, hit] = [at, b];
        }
      }
      const value = y + (hit?.kind === s.now ? 260 : hit ? -Math.abs(hit.kind - s.now) * 16 : 0) - c * 0.12;
      if (value > best) [best, x] = [value, c];
    }
    s.x = x;
    pad.keys.push('Space');
  },
  'zigzag-path'(s, pad) {
    if (s.fall) return;
    if (!s.run) return void pad.keys.push('Space');
    // Turns as late as the middle of the last tile.
    const [u, v] = s.way ? [s.u, s.v + 0.45] : [s.u + 0.45, s.v];
    if (!under(s, u, v)) pad.keys.push('Space');
  },
  curling(s, pad, note) {
    if (s.mode !== 'aim' || (s.shot + s.first) % 2) {
      note.t = 0;
      pad.held = false;
      return;
    }
    note.t = (note.t ?? 0) + 1;
    if (note.t === 1) note.plan = plan(s, 0, 2);
    if (note.t < 45) Object.assign(pad, { held: true, x0: 160, y0: 400, x: 160 - note.plan.aim * 420, y: 412 + note.plan.power * 150 });
    else if (note.t === 45) Object.assign(pad, { held: false, release: true });
  },
  'area-cut'(s, pad, note) {
    note.t = (note.t ?? 0) + 1;
    if (s.walls.length || s.wait > 0 || note.t < 30) return;
    // Looks for a cell far from every ball, or one next to land.
    let [best, at, flat] = [0, -1, false];
    for (let i = 0; i < 720; i += 7) if (!s.cells[i]) for (const f of [true, false]) {
      const [x, y] = [(i % 24) * 15 + 7, Math.floor(i / 24) * 15 + 7];
      const near = Math.min(...s.balls.map((b: { x: number; y: number }) => (f ? Math.abs(b.y - y) : Math.abs(b.x - x)) + 0.25 * Math.hypot(b.x - x, b.y - y)));
      if (near > best) [best, at, flat] = [near, i, f];
    }
    if (best < 45 || at < 0) return;
    note.t = 0;
    const [x, y] = [(at % 24) * 15 + 7, Math.floor(at / 24) * 15 + 7];
    Object.assign(pad, { release: true, x0: x, y0: y, x: x + (flat ? 40 : 0), y: y + (flat ? 0 : 40) });
  },
  'light-trails'(s, pad) {
    if (s.ready > 0 || s.wait > 0 || s.turns.length || s.tick < 0.8) return;
    const way = choose(s, 0, () => 0.5, 0, true);
    if (way !== s.riders[0].way) pad.keys.push(['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][way]);
  },
  'alien-rows'(s, pad) {
    pad.left = pad.right = false;
    const threat = s.bombs.filter((b: { x: number; y: number }) => b.y > 320 && b.y < 505 && Math.abs(b.x - s.x) < 24)[0];
    const on = s.rows.flatMap((v: boolean, i: number) => (v ? [i] : []));
    if (!on.length) return;
    // Aims a little ahead of the lowest one nearby.
    const goal = on.map((i: number) => s.ox + (i % 8) * 38 + s.way * 14).sort((a: number, b: number) => Math.abs(a - s.x) - Math.abs(b - s.x))[0];
    const dx = threat ? (s.x > threat.x ? (s.x > 370 ? -99 : 99) : s.x < 30 ? 99 : -99) : goal - s.x;
    pad.right = dx > 3;
    pad.left = dx < -3;
    pad.fire = Math.abs(goal - s.x) < 9;
  },
};
