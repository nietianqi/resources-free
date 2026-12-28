import type { GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect } from '../canvas-stage.ts';
import { create, drop, FLOOR, HEIGHT, step, WIDTH, type Block, type State } from './logic.ts';
import css from './style.css?inline';

const main: GameMain = (shell) => {
  let s: State = create();
  let camera = 0;
  let chips: (Block & { y: number; vy: number; floor: number })[] = [];
  let ring = 0;
  const score = () => s.floors.length - 1;
  const stats = () => {
    shell.stat('score', score());
    shell.stat('best', Math.max(score(), shell.client.bests.classic ?? 0));
  };
  const colour = (floor: number, light: number) => `hsl(${(18 + floor * 9) % 360} 72% ${light}%)`;
  const base = (floor: number) => HEIGHT - 70 - (floor - camera) * FLOOR;

  const press = () => {
    const falling = { ...s.moving };
    const result = drop(s);
    if (!result) {
      chips.push({ ...falling, y: 0, vy: 0, floor: s.floors.length });
      s.moving.width = 0;
      return game.end(score(), { delay: 800 });
    }
    if (result.cut) chips.push({ ...result.cut, y: 0, vy: 0, floor: s.floors.length - 1 });
    if (result.perfect) ring = 1;
    shell.sound(result.perfect ? (s.perfect >= 3 ? 'bonus' : 'score') : 'move');
    stats();
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      camera = ring = 0;
      chips = [];
      stats();
    },
    update(dt) {
      step(s, dt);
      camera += (Math.max(0, s.floors.length - 8) - camera) * Math.min(1, dt * 6);
      ring = Math.max(0, ring - dt * 2.4);
      for (const chip of chips) {
        chip.vy += 1300 * dt;
        chip.y += chip.vy * dt;
      }
      chips = chips.filter((chip) => chip.y < HEIGHT);
    },
    draw(g) {
      const night = Math.min(1, camera / 60);
      const sky = g.createLinearGradient(0, 0, 0, HEIGHT);
      sky.addColorStop(0, `hsl(${215 + night * 30} 60% ${62 - night * 45}%)`);
      sky.addColorStop(1, `hsl(${28 + night * 230} 75% ${84 - night * 50}%)`);
      g.fillStyle = sky;
      g.fillRect(0, 0, WIDTH, HEIGHT);
      for (let i = 0; i < 9; i++) {
        const y = (i * 173 + camera * FLOOR * 0.35) % (HEIGHT + 80) - 40;
        const x = (i * 119) % WIDTH;
        if (camera > 40) circle(g, x, y, 1.6, '#fff');
        else {
          g.fillStyle = '#ffffff66';
          g.beginPath();
          g.ellipse(x, y, 34, 11, 0, 0, 7);
          g.ellipse(x + 16, y - 8, 20, 11, 0, 0, 7);
          g.fill();
        }
      }
      if (camera < 4) roundRect(g, 0, base(0) + FLOOR, WIDTH, HEIGHT, 0, '#5c7a4a');
      const block = ({ x, width }: Block, floor: number, y: number) => {
        if (width <= 0) return;
        roundRect(g, x, y, width, FLOOR - 1, 3, colour(floor, 56));
        g.fillStyle = colour(floor, 72);
        g.fillRect(x, y, width, 5);
        g.fillStyle = colour(floor, 40);
        for (let w = x + 10; w + 9 < x + width - 4; w += 20) g.fillRect(w, y + 11, 9, 11);
      };
      s.floors.forEach((floor, i) => i > camera - 4 && block(floor, i, base(i)));
      block(s.moving, s.floors.length, base(s.floors.length));
      for (const chip of chips) block(chip, chip.floor, base(chip.floor) + chip.y);
      if (ring > 0) {
        const top = s.floors.at(-1)!;
        const grow = (1 - ring) * 16;
        g.strokeStyle = `rgba(255,255,255,${ring})`;
        g.lineWidth = 3;
        g.strokeRect(top.x - grow, base(s.floors.length - 1) - grow, top.width + grow * 2, FLOOR + grow * 2);
      }
    },
    pointer(kind) {
      if (kind === 'down') press();
    },
    key(code, down) {
      if (code !== 'Space' && code !== 'Enter' && code !== 'ArrowDown') return false;
      if (down) press();
      return true;
    },
  });
  game.intro();
};
export { css };
export default main;
