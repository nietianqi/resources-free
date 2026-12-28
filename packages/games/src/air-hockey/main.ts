import type { GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect } from '../canvas-stage.ts';
import { create, drive, GOAL, HEIGHT, limit, MALLET, PUCK, step, TARGET, think, WIDTH, winner, type Level, type State } from './logic.ts';
import css from './style.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const PAINT = [['#ff5d5d', '#b3261e'], ['#4aa3ff', '#1c5fb0']];
/** Arrows for the player at the bottom, WASD for the one at the top. */
const KEYS = [['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], ['KeyA', 'KeyD', 'KeyW', 'KeyS']];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as Partial<Record<Level, number>> | null;
  const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.[l]) || 0])) as Record<Level, number>;
  let mode: Level | 'two' = 'easy';
  let s: State = create();
  let flash = 0;
  const held = new Set<string>();
  /** Which finger or mouse holds which mallet. */
  const fingers = new Map<number, 0 | 1>();
  const targets: ([number, number] | null)[] = [null, null];
  const stats = () => {
    shell.stat('goals', `${s.goals[0]} : ${s.goals[1]}`, t('score'));
    shell.stat('goal', TARGET);
    shell.stat('streak', mode === 'two' ? '–' : streak[mode]);
  };
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      flash = 0;
      held.clear();
      fingers.clear();
      targets.fill(null);
      stats();
    },
    update(dt) {
      flash = Math.max(0, flash - dt);
      for (const side of [0, 1] as const) {
        if (side === 1 && mode !== 'two') continue;
        const m = s.mallets[side];
        // Alone, both sets of keys move the mallet at the bottom.
        const sets = mode === 'two' ? [KEYS[side]] : KEYS;
        const on = (i: number) => sets.some((keys) => held.has(keys[i]));
        const dx = Number(on(1)) - Number(on(0));
        const dy = Number(on(3)) - Number(on(2));
        const target = targets[side];
        if (dx || dy) {
          targets[side] = null;
          drive(m, side, m.x + dx * 100, m.y + dy * 100, 430, dt);
        } else if (target) drive(m, side, ...target, 1500, dt);
        else drive(m, side, m.x, m.y, 0, dt);
      }
      if (mode !== 'two') think(s, mode, dt, Math.random);
      const event = step(s, dt);
      if (event === 'hit') shell.sound('tap');
      if (event === 'wall' && Math.hypot(s.puck.vx, s.puck.vy) > 90) shell.sound('move');
      if (event !== 'goal0' && event !== 'goal1') return;
      flash = 0.7;
      shell.sound(event === 'goal0' || mode === 'two' ? 'bonus' : 'bad');
      stats();
      const who = winner(s);
      if (who === null) return;
      const detail = `${s.goals[0]} : ${s.goals[1]}`;
      if (mode === 'two') return game.end(0, { won: true, mode: 'two', title: `★ ${t(who ? 'player2' : 'player1')}`, detail });
      streak[mode] = who ? 0 : streak[mode] + 1;
      client.store(streak);
      game.end(streak[mode], { won: who === 0, mode, detail });
    },
    draw(g) {
      roundRect(g, 0, 0, WIDTH, HEIGHT, 14, '#eaf4fb');
      g.strokeStyle = '#e4636e';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(0, HEIGHT / 2);
      g.lineTo(WIDTH, HEIGHT / 2);
      g.stroke();
      g.strokeStyle = '#8fc0e8';
      g.lineWidth = 3;
      for (const [y, r] of [[HEIGHT / 2, 52], [0, 88], [HEIGHT, 88]]) {
        g.beginPath();
        g.arc(WIDTH / 2, y, r, 0, Math.PI * 2);
        g.stroke();
      }
      for (const side of [0, 1]) roundRect(g, (WIDTH - GOAL) / 2, side ? -6 : HEIGHT - 6, GOAL, 12, 6, PAINT[side][1]);
      g.globalAlpha = 0.16 + flash;
      g.fillStyle = '#5f7f99';
      g.font = '800 54px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(s.goals[1]), WIDTH - 40, HEIGHT / 2 - 44);
      g.fillText(String(s.goals[0]), WIDTH - 40, HEIGHT / 2 + 48);
      g.globalAlpha = 1;
      s.mallets.forEach((m, side) => {
        circle(g, m.x, m.y + 4, MALLET, '#0003');
        circle(g, m.x, m.y, MALLET, PAINT[side][1]);
        circle(g, m.x, m.y, MALLET * 0.84, PAINT[side][0]);
        circle(g, m.x, m.y - 2, MALLET * 0.42, PAINT[side][1]);
        circle(g, m.x, m.y - 4, MALLET * 0.36, '#ffffff90');
      });
      circle(g, s.puck.x, s.puck.y + 3, PUCK, '#0003');
      circle(g, s.puck.x, s.puck.y, PUCK, '#22303c');
      circle(g, s.puck.x, s.puck.y, PUCK * 0.62, '#3d5163');
    },
    pointer(kind, x, y, id) {
      if (kind === 'down') fingers.set(id, mode === 'two' && y < HEIGHT / 2 ? 1 : 0);
      const side = fingers.get(id);
      // The mouse leads the mallet without a pressed button.
      if (side === undefined && kind === 'move' && mode !== 'two') targets[0] = limit(0, x, y);
      if (side === undefined) return;
      targets[side] = limit(side, x, side ? y + 14 : y - 14);
      if (kind === 'up') fingers.delete(id);
    },
    key(code, down) {
      if (!KEYS.flat().includes(code)) return false;
      if (down) held.add(code);
      else held.delete(code);
      return true;
    },
  });
  shell.select('difficulty', [...LEVELS.map((value) => ({ value: value as string, text: t(value) })), { value: 'two', text: t('twoPlayers') }], mode, (value) => {
    mode = value as Level | 'two';
    game.start();
  });
  stats();
  game.intro();
};
export { css };
export default main;
