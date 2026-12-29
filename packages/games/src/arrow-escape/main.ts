import { sketch } from '../sketch/sketch.ts';
import { COLORS, join, path, poly, rect, stroke } from '../sketch/svg.ts';
import { ahead, blocker, make, solved, tap, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style, loose: 1,
  size: (p) => [p.size, p.size],
  open: (p) => [...p.arrows.map(() => 1), 0],
  count: (p, s) => s.slice(0, p.arrows.length).filter(Boolean).length,
  fee: (before, after) => 5 * Math.max(0, after.at(-1)! - before.at(-1)!),
  draw(p, s) {
    const n = p.size;
    const spot = (i: number): [number, number] => [(i % n) + 0.5, Math.floor(i / n) + 0.5];
    return rect(0, 0, n, n, '#f6f3ea', 0.25) + join(Array.from({ length: n * n }, (_, i) => i), (i) => `<circle cx="${spot(i)[0]}" cy="${spot(i)[1]}" r=".05" fill="#d5cdbb"/>`) +
      join(p.arrows, (arrow, k) => {
        const [head, neck] = arrow.map(spot);
        const [dx, dy] = [head[0] - neck[0], head[1] - neck[1]];
        const color = COLORS[(k * 7) % COLORS.length];
        const far = (ahead(n, arrow).length + arrow.length + 1);
        const tip = [head[0] + dx * 0.34, head[1] + dy * 0.34];
        const wing = (d: number) => [head[0] - dx * 0.02 + dy * d, head[1] - dy * 0.02 - dx * d];
        // A wide clear line under the arrow makes it easier to hit.
        return `<g class="arrow${s[k] ? '' : ' gone'}" data-a="${k}" style="--x:${dx * far}px;--y:${dy * far}px">${stroke(poly(arrow.map(spot)), 'transparent', 0.9)}${stroke(poly([...arrow.map(spot)]), color, 0.24)}${path(poly([tip, wing(0.32), wing(-0.32)] as [number, number][]) + 'z', color, `stroke="${color}" stroke-width=".08" stroke-linejoin="round"`)}</g>`;
      });
  },
  act(p, s, touch) {
    if (touch.phase !== 'up' || touch.far) return null;
    const cell = Math.floor(touch.y) * p.size + Math.floor(touch.x);
    const k = p.arrows.findIndex((arrow, i) => s[i] && arrow.includes(cell));
    return k < 0 ? null : tap(p, s, k);
  },
  hint(p, s) {
    const free = p.arrows.findIndex((_, i) => s[i] && blocker(p, s, i) < 0);
    return free < 0 ? null : tap(p, s, free);
  },
});
export const css = game.css;
export default game.default;
