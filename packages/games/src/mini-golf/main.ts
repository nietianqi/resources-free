import { h, localized, type GameMain } from '@gp/game-sdk';
import { arcade, circle, roundRect } from '../canvas-stage.ts';
import { BALL, create, CUP, HEIGHT, hit, HOLES, isDone, moverBox, moving, nextHole, PAR, step, total, WIDTH, type State } from './logic.ts';
import css from './style.css?inline';

const WORDS = {
  en: { hole: 'Hole', par: 'Par', strokes: 'Strokes', total: 'Total', intro: 'Pull back anywhere and let go.', hit: 'Hit', water: 'Water: one extra stroke' },
  zh: { hole: '球洞', par: '标准杆', strokes: '杆数', total: '总杆数', intro: '在任意位置向后拖，松手击球。', hit: '击球', water: '落水，加一杆' },
  ja: { hole: 'ホール', par: 'パー', strokes: '打数', total: '合計', intro: '好きな場所で後ろへ引いて離します。', hit: '打つ', water: '池ポチャ：1打追加' },
  es: { hole: 'Hoyo', par: 'Par', strokes: 'Golpes', total: 'Total', intro: 'Arrastra hacia atrás y suelta.', hit: 'Golpear', water: 'Agua: un golpe más' },
  pt: { hole: 'Buraco', par: 'Par', strokes: 'Tacadas', total: 'Total', intro: 'Puxe para trás e solte.', hit: 'Tacar', water: 'Água: uma tacada a mais' },
};

const main: GameMain = (shell) => {
  const { client } = shell;
  const words = localized(client.locale, WORDS);
  let s: State = create();
  let angle = -Math.PI / 2;
  let power = 0.5;
  let pull: { x: number; y: number } | null = null;
  let aiming = false;
  let wait = 0;
  let note = '';
  const held = new Set<string>();
  const stats = () => {
    const hole = HOLES[s.hole];
    shell.stat('hole', `${s.hole + 1}/${HOLES.length}`, words.hole);
    shell.stat('par', hole.par, words.par);
    shell.stat('strokes', wait ? s.card.at(-1)! : s.strokes, words.strokes);
    shell.stat('total', total(s) + (wait ? 0 : s.strokes), words.total);
    shell.stat('best', client.bests.classic ?? '–');
  };
  const shoot = () => {
    if (!game.playing || wait || !hit(s, angle, power)) return;
    note = '';
    shell.sound('tap');
    stats();
  };
  /** How the hole went against par, as golfers write it. */
  const versus = (strokes: number, par: number) => (strokes === par ? '±0' : strokes < par ? `−${par - strokes}` : `+${strokes - par}`);
  const game = arcade(shell, {
    width: WIDTH,
    height: HEIGHT,
    reset() {
      s = create();
      angle = -Math.PI / 2;
      power = 0.5;
      pull = null;
      aiming = false;
      wait = 0;
      note = '';
      held.clear();
      stats();
    },
    update(dt) {
      if (wait > 0) {
        wait -= dt;
        if (wait > 0) return;
        wait = 0;
        if (isDone(s)) {
          const sum = total(s);
          return game.end(sum, { won: sum <= PAR, title: `${words.total}: ${sum} (${versus(sum, PAR)})`, detail: s.card.map((n, i) => `${i + 1}: ${n}`).join(' · '), delay: 100 });
        }
        nextHole(s);
        const [cx, cy] = HOLES[s.hole].cup;
        angle = Math.atan2(cy - s.y, cx - s.x);
        note = '';
        return stats();
      }
      if (held.has('ArrowLeft')) angle -= dt * 1.5;
      if (held.has('ArrowRight')) angle += dt * 1.5;
      if (held.has('ArrowUp')) power = Math.min(1, power + dt * 0.6);
      if (held.has('ArrowDown')) power = Math.max(0.05, power - dt * 0.6);
      const event = step(s, dt);
      if (event === 'wall' && Math.hypot(s.vx, s.vy) > 60) shell.sound('move');
      if (event === 'water') {
        shell.sound('bad');
        note = words.water;
        stats();
      }
      if (event === 'in' || event === 'limit') {
        const strokes = s.card.at(-1)!;
        shell.sound(event === 'in' ? 'bonus' : 'bad');
        note = `${words.hole} ${s.hole + 1}: ${strokes} (${versus(strokes, HOLES[s.hole].par)})`;
        shell.say(note);
        wait = 1.5;
        stats();
      }
    },
    draw(g) {
      const hole = HOLES[s.hole];
      roundRect(g, 0, 0, WIDTH, HEIGHT, 10, '#8a5a34');
      roundRect(g, 10, 10, WIDTH - 20, HEIGHT - 20, 6, '#5cb85f');
      for (let y = 10; y < HEIGHT - 20; y += 80) roundRect(g, 10, y, WIDTH - 20, Math.min(40, HEIGHT - 10 - y), 0, '#66c169');
      for (const [x, y, w, h_] of hole.sand ?? []) roundRect(g, x, y, w, h_, 18, '#ecd59a');
      for (const [x, y, w, h_] of hole.water ?? []) {
        roundRect(g, x, y, w, h_, 18, '#3f9fe0');
        roundRect(g, x + w * 0.2, y + h_ * 0.35, w * 0.35, 3, 2, '#ffffff80');
        roundRect(g, x + w * 0.45, y + h_ * 0.6, w * 0.3, 3, 2, '#ffffff80');
      }
      const [cx, cy] = hole.cup;
      circle(g, cx, cy, CUP, '#1d3b22');
      if (!wait && Math.hypot(s.x - cx, s.y - cy) > 45) {
        roundRect(g, cx - 1.5, cy - 48, 3, 48, 1, '#fff');
        g.fillStyle = '#e63946';
        g.beginPath();
        g.moveTo(cx + 1.5, cy - 48);
        g.lineTo(cx + 25, cy - 40);
        g.lineTo(cx + 1.5, cy - 31);
        g.fill();
      }
      const block = ([x, y, w, h_]: readonly number[], top: string, side: string) => {
        roundRect(g, x, y + 4, w, h_, 4, side);
        roundRect(g, x, y, w, h_, 4, top);
      };
      for (const wall of hole.walls) block(wall, '#b97a47', '#7a4a26');
      for (const mover of hole.movers ?? []) block(moverBox(mover, s.time), '#ffc933', '#b8860b');
      for (const [x, y, r] of hole.posts ?? []) {
        circle(g, x, y + 4, r, '#8f2530');
        circle(g, x, y, r, '#e4525f');
        circle(g, x, y, r * 0.55, '#fff3');
      }
      const ready = !moving(s) && !wait && game.playing;
      if (ready) {
        const long = 26 + power * 105;
        g.strokeStyle = '#ffffffd0';
        g.lineWidth = 3;
        g.setLineDash([3, 8]);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(s.x + Math.cos(angle) * 14, s.y + Math.sin(angle) * 14);
        g.lineTo(s.x + Math.cos(angle) * long, s.y + Math.sin(angle) * long);
        g.stroke();
        g.setLineDash([]);
        roundRect(g, 70, HEIGHT - 24, 220, 9, 4, '#0006');
        roundRect(g, 70, HEIGHT - 24, 220 * power, 9, 4, power > 0.75 ? '#ff6b57' : '#ffc933');
      }
      const deep = wait > 0 && s.x === cx && s.y === cy ? 0.7 : 1;
      if (deep === 1) circle(g, s.x + 1.5, s.y + 3, BALL, '#0003');
      circle(g, s.x, s.y, BALL * deep, '#fff');
      if (note) {
        g.font = '700 17px system-ui, sans-serif';
        const wide = g.measureText(note).width + 28;
        roundRect(g, (WIDTH - wide) / 2, 252, wide, 36, 10, '#12343be8');
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.fillText(note, WIDTH / 2, 276);
      }
    },
    pointer(kind, x, y) {
      if (wait || moving(s)) return;
      if (kind === 'down') pull = { x, y };
      if (!pull) return;
      const dx = pull.x - x;
      const dy = pull.y - y;
      const far = Math.hypot(dx, dy);
      if (kind !== 'down') aiming = far > 10;
      if (aiming) {
        angle = Math.atan2(dy, dx);
        power = Math.min(1, far / 150);
      }
      if (kind !== 'up') return;
      pull = null;
      if (aiming) shoot();
      aiming = false;
    },
    key(code, down) {
      if (code.startsWith('Arrow')) {
        if (down) held.add(code);
        else held.delete(code);
        return true;
      }
      if (code !== 'Space') return false;
      if (down) shoot();
      return true;
    },
  });
  shell.tools.append(h('button', { type: 'button', class: 'gp-tool', onclick: shoot }, words.hit));
  stats();
  game.intro(words.intro);
};
export { css };
export default main;
