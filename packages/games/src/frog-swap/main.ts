import { sketch } from '../sketch/sketch.ts';
import { at, disc, join, path, rect, stroke } from '../sketch/svg.ts';
import { begin, hop, make, solve, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

/** On a tall screen the stones lie in an arc, so that they stay large enough. */
const spot = (p: Puzzle, i: number): [number, number] => {
  const n = 2 * p.each + 1;
  const angle = Math.PI * (1.08 + (0.84 * i) / (n - 1));
  const r = n / 2.3;
  return [r + 1 + r * Math.cos(angle), r + 1.4 + r * 0.95 * Math.sin(angle)];
};
const frog = (color: string, dark: string) => `<ellipse cx="0" cy=".06" rx=".36" ry=".3" fill="${color}"/><ellipse cx="-.3" cy=".24" rx=".16" ry=".1" fill="${dark}"/><ellipse cx=".3" cy=".24" rx=".16" ry=".1" fill="${dark}"/>${disc(-0.18, -0.24, 0.13, color)}${disc(0.18, -0.24, 0.13, color)}${disc(-0.18, -0.26, 0.08, '#fff')}${disc(0.18, -0.26, 0.08, '#fff')}`;
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [(2 * p.each + 1) / 1.15 + 2, (2 * p.each + 1) / 2.3 + 2.6],
  open: begin,
  draw(p, s) {
    const [w, h] = [(2 * p.each + 1) / 1.15 + 2, (2 * p.each + 1) / 2.3 + 2.6];
    // Every frog keeps its element: the ones that go right are counted from the right, so none overtakes.
    let [right, left] = [0, 0];
    return rect(0, 0, w, h, '#2b7fa3', 0.4) + join(Array.from({ length: 9 }, (_, i) => i), (i) => stroke(`M${((i * 37) % 90) / 100 * w} ${0.5 + ((i * 23) % 80) / 100 * h}q.2 -.12 .4 0t.4 0`, '#5fb0cf', 0.05)) +
      join(s, (_, i) => `<ellipse cx="${spot(p, i)[0]}" cy="${spot(p, i)[1] + 0.2}" rx=".47" ry=".34" fill="#8a9684"/><ellipse cx="${spot(p, i)[0]}" cy="${spot(p, i)[1] + 0.14}" rx=".47" ry=".32" fill="#b4bfa8"/>`) +
      join(s.map((v, i) => ({ v, i, id: v === 1 ? `r${right++}` : v === 2 ? `l${left++}` : '' })).filter(({ v }) => v).sort((a, b) => (a.id < b.id ? -1 : 1)), ({ v, i, id }) => {
        const free = hop(s, i) !== null;
        return at(...spot(p, i), frog(v === 1 ? '#6ac04a' : '#e58a2f', v === 1 ? '#3f8a2a' : '#b05f14') + disc(v === 1 ? -0.14 : -0.22, -0.26, 0.045, '#111') + disc(v === 1 ? 0.22 : 0.14, -0.26, 0.045, '#111') + stroke('M-.14 .1q.14 .1 .28 0', '#2b2721', 0.035) + (free ? path(v === 1 ? 'M-.12 .52l.26 .1l-.26 .1z' : 'M.12 .52l-.26 .1l.26 .1z', '#ffe27a') : ''), `class="glide" data-k="${id}"`);
      });
  },
  act(p, s, touch) {
    if (touch.phase !== 'down') return null;
    const i = s.findIndex((_, k) => Math.hypot(spot(p, k)[0] - touch.x, spot(p, k)[1] - touch.y) < 0.52);
    return i < 0 ? null : hop(s, i);
  },
  hint(p, s) {
    const way = solve(p, s);
    if (way) return way[0] ?? null;
    // Stuck: back to the start, because no way leads to the goal any more.
    return begin(p);
  },
});
export const css = game.css;
export default game.default;
