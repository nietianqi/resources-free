import { sketch } from '../sketch/sketch.ts';
import { disc, join, rect, stroke } from '../sketch/svg.ts';
import { make, point, solved, tangled, type Puzzle } from './logic.ts';
import style from './style.css?inline';

let held = -1;
const closest = (s: number[], x: number, y: number): number => {
  let [best, least] = [-1, 9];
  for (let i = 0; i < s.length / 2; i++) {
    const d = Math.hypot(s[2 * i] - x, s[2 * i + 1] - y);
    if (d < least) [best, least] = [i, d];
  }
  return best;
};
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: () => [100, 100],
  open: (p) => p.start,
  count: (p, s) => `${p.lines.length - tangled(p.lines, s).size}/${p.lines.length}`,
  draw(p, s, touch) {
    const bad = tangled(p.lines, s);
    const line = ([a, b]: [number, number]) => `M${point(s, a).join(' ')}L${point(s, b).join(' ')}`;
    return rect(1, 1, 98, 98, '#0f2f3b', 4) + stroke(join(p.lines, (l, i) => (bad.has(i) ? '' : line(l))), '#5fd08a', 1, 'class="cheer"') + stroke(join(p.lines, (l, i) => (bad.has(i) ? line(l) : '')), '#ff8f7d', 0.8) +
      join(Array.from({ length: s.length / 2 }, (_, i) => i), (i) => disc(...point(s, i), touch && i === held ? 4.4 : 3.2, touch && i === held ? '#ffe27a' : '#f4f8f8', 'stroke="#0f2f3b" stroke-width="1"'));
  },
  act(_, s, touch) {
    if (touch.phase === 'down') held = closest(s, touch.x, touch.y);
    if (touch.phase !== 'move' || held < 0) return null;
    const keep = (v: number) => Math.round(Math.min(95, Math.max(5, v)) * 10) / 10;
    return s.map((v, i) => (i === 2 * held ? keep(touch.x) : i === 2 * held + 1 ? keep(touch.y) : v));
  },
  hint(p, s) {
    // The point whose lines cross most often goes to its place in the solution.
    const bad = tangled(p.lines, s);
    const weight = Array.from({ length: s.length / 2 }, (_, i) => ({ i, away: Math.hypot(s[2 * i] - p.home[2 * i], s[2 * i + 1] - p.home[2 * i + 1]), n: p.lines.filter((l, k) => bad.has(k) && l.includes(i)).length }));
    const pick = weight.filter((w) => w.away > 0.5).sort((a, b) => b.n - a.n)[0];
    return pick ? s.map((v, i) => (i >> 1 === pick.i ? p.home[i] : v)) : null;
  },
});
export const css = game.css;
export default game.default;
