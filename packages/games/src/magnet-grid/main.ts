import { beside } from '../puzzle/solver.ts';
import { sketch } from '../sketch/sketch.ts';
import { disc, join, rect, stroke, text } from '../sketch/svg.ts';
import { lines, make, owners, pole, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.w + 1.7, p.h + 1.7],
  open: (p) => p.pieces.map(() => -1),
  draw(p, s) {
    const owner = owners(p.pieces);
    const all = lines(p.w, p.h);
    const at = (i: number): [number, number] => [(i % p.w) + 0.85, Math.floor(i / p.w) + 0.85];
    const label = (want: number | null, k: number, kind: number, x: number, y: number) => {
      if (want === null) return '';
      const line = all[k].map((i) => pole(p.pieces, owner, s, i));
      const on = line.filter((v) => v === kind).length;
      return text(x, y, 0.42, want, `class="side ${on > want || on + line.filter((v) => v === null).length < want ? 'over' : on === want ? 'met' : ''}"`);
    };
    return join(p.pieces, ([a, b], k) => {
      const [x, y] = at(a);
      const lying = b === a + 1;
      return rect(x + 0.04, y + 0.04, lying ? 1.92 : 0.92, lying ? 0.92 : 1.92, s[k] === 0 ? '#cfc8b8' : '#fbf8f1', 0.18, 'class="cheer" stroke="#4a4437" stroke-width=".05"');
    }) +
      join(owner, (_, i) => {
        const v = pole(p.pieces, owner, s, i);
        const [x, y] = at(i);
        if (v === null) return '';
        if (!v) return disc(x + 0.5, y + 0.5, 0.07, '#8e8673');
        const clash = beside(i, p.w, p.h).some((n) => owner[n] !== owner[i] && pole(p.pieces, owner, s, n) === v);
        return disc(x + 0.5, y + 0.5, 0.34, v > 0 ? '#d8402f' : '#2f6fd0', clash ? 'stroke="#ffb400" stroke-width=".09"' : '') + stroke(`M${x + 0.33} ${y + 0.5}h.34${v > 0 ? `M${x + 0.5} ${y + 0.33}v.34` : ''}`, '#fff', 0.09);
      }) +
      disc(0.42, 0.42, 0.27, '#d8402f') + stroke('M.29 .42h.26M.42 .29v.26', '#fff', 0.07) + disc(p.w + 1.28, p.h + 1.28, 0.27, '#2f6fd0') + stroke(`M${p.w + 1.15} ${p.h + 1.28}h.26`, '#fff', 0.07) +
      join(p.plus, (n, k) => (k < p.h ? label(n, k, 1, 0.42, k + 1.37) : label(n, k, 1, k - p.h + 1.35, 0.44))) +
      join(p.minus, (n, k) => (k < p.h ? label(n, k, -1, p.w + 1.28, k + 1.37) : label(n, k, -1, k - p.h + 1.35, p.h + 1.3)));
  },
  act(p, s, touch) {
    if (touch.phase !== 'down') return null;
    const [x, y] = [Math.floor(touch.x - 0.85), Math.floor(touch.y - 0.85)];
    if (x < 0 || y < 0 || x >= p.w || y >= p.h) return null;
    const i = y * p.w + x;
    const k = owners(p.pieces)[i];
    // The square under the finger turns plus, minus, blank and open again.
    const own = p.pieces[k][0] === i ? [1, 2] : [2, 1];
    const next = touch.cross ? (s[k] === 0 ? -1 : 0) : s[k] < 0 ? own[0] : s[k] === own[0] ? own[1] : s[k] === own[1] ? 0 : -1;
    return s.map((v, j) => (j === k ? next : v));
  },
  cross: true,
  hint(p, s, random) {
    const wrong = s.flatMap((v, i) => (v >= 0 && v !== p.solution[i] ? [i] : []));
    const list = wrong.length ? wrong : s.flatMap((v, i) => (v < 0 ? [i] : []));
    const pick = list[Math.floor(random() * list.length)];
    return pick === undefined ? null : s.map((v, i) => (i === pick ? p.solution[i] : v));
  },
});
export const css = game.css;
export default game.default;
