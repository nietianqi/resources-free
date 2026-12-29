import { sketch } from '../sketch/sketch.ts';
import { COLORS, disc, join, poly, rect, sheet, stroke, text } from '../sketch/svg.ts';
import { complete, extend, make, pack, solved, unpack, type Puzzle } from './logic.ts';
import style from './style.css?inline';

let color = -1;
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size, p.size],
  open: (p) => p.ways.map(() => 0),
  count: (p, s) => `${Math.round((new Set(unpack(p, s).flat()).size / p.size ** 2) * 100)}%`,
  draw(p, s) {
    const spot = (i: number): [number, number] => [(i % p.size) + 0.5, Math.floor(i / p.size) + 0.5];
    return sheet(p.size, p.size) +
      join(unpack(p, s), (way, c) => join(way, (i) => rect(spot(i)[0] - 0.5, spot(i)[1] - 0.5, 1, 1, COLORS[c], 0, 'fill-opacity=".16"')) + (way.length > 1 ? stroke(poly(way.map(spot)), COLORS[c], 0.3, 'class="cheer"') : '')) +
      join(p.ways, (way, c) => join([way[0], way.at(-1)!], (i) => disc(...spot(i), 0.34, COLORS[c]) + text(spot(i)[0], spot(i)[1] + 0.02, 0.36, 'ABCDEFGHIJ'[c], 'style="fill:#fff"')));
  },
  act(p, s, touch) {
    const [x, y] = [Math.floor(touch.x), Math.floor(touch.y)];
    if (x < 0 || y < 0 || x >= p.size || y >= p.size || touch.phase === 'up') return null;
    const here = y * p.size + x;
    const ways = unpack(p, s);
    if (touch.phase === 'down') {
      color = p.ways.findIndex((way) => way[0] === here || way.at(-1) === here);
      if (color >= 0) return pack(ways.map((way, c) => (c === color ? [here] : way)));
      color = ways.findIndex((way) => way.includes(here));
      return color < 0 ? null : pack(ways.map((way, c) => (c === color ? way.slice(0, way.indexOf(here) + 1) : way)));
    }
    if (color < 0) return null;
    const next = extend(p, ways, color, here);
    return next && pack(next);
  },
  hint(p, s, random) {
    const ways = unpack(p, s);
    const same = (c: number) => complete(p, ways[c], c) && ways[c].length === p.ways[c].length && ways[c].every((i) => p.ways[c].includes(i));
    const open = p.ways.flatMap((_, c) => (same(c) ? [] : [c]));
    if (!open.length) return null;
    const pick = open[Math.floor(random() * open.length)];
    const right = p.ways[pick];
    return pack(ways.map((way, c) => {
      if (c === pick) return right;
      const hit = way.findIndex((i) => right.includes(i));
      return hit < 0 ? way : way.slice(0, hit);
    }));
  },
});
export const css = game.css;
export default game.default;
