import { sketch } from '../sketch/sketch.ts';
import { disc, join, rect, stroke, text } from '../sketch/svg.ts';
import { crossings, make, pairs, solved, total, type Puzzle } from './logic.ts';
import style from './style.css?inline';

/** Adds a bridge between two islands: none, one, two, none. Crossing bridges are not possible. */
const build = (p: Puzzle, s: number[], k: number): number[] | null => {
  if (k < 0) return null;
  const blocked = crossings(p.islands, pairs(p.islands)).some(([a, b]) => (a === k && s[b]) || (b === k && s[a]));
  return blocked ? null : s.map((v, i) => (i === k ? (v + 1) % 3 : v));
};
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size, p.size],
  open: (p) => p.solution.map(() => 0),
  draw(p, s, touch) {
    const links = pairs(p.islands);
    const from = touch ? p.islands.findIndex((i) => Math.hypot(i.x + 0.5 - touch.x0, i.y + 0.5 - touch.y0) < 0.55) : -1;
    return rect(0, 0, p.size, p.size, '#2f86b5', 0.25) +
      stroke(join(links, ([a, b]) => `M${p.islands[a].x + 0.5} ${p.islands[a].y + 0.5}L${p.islands[b].x + 0.5} ${p.islands[b].y + 0.5}`), '#ffffff2e', 0.03) +
      join(links, ([a, b], k) => {
        const [i, j] = [p.islands[a], p.islands[b]];
        const lying = i.y === j.y;
        return stroke(join(s[k] === 2 ? [-0.11, 0.11] : s[k] ? [0] : [], (d) => `M${i.x + 0.5 + (lying ? 0 : d)} ${i.y + 0.5 + (lying ? d : 0)}L${j.x + 0.5 + (lying ? 0 : d)} ${j.y + 0.5 + (lying ? d : 0)}`), '#f6d58b', 0.1, 'class="cheer"');
      }) +
      join(p.islands, (i, k) => {
        const n = total(p, links, s, k);
        return disc(i.x + 0.5, i.y + 0.5, 0.4, k === from ? '#ffe27a' : n === i.n ? '#a9d18e' : '#f7f1df', 'stroke="#22506b" stroke-width=".05"') + text(i.x + 0.5, i.y + 0.52, 0.44, i.n, n > i.n ? 'class="over"' : '');
      });
  },
  act(p, s, touch) {
    if (touch.phase !== 'up') return null;
    const links = pairs(p.islands);
    const at = (x: number, y: number) => p.islands.findIndex((i) => Math.hypot(i.x + 0.5 - x, i.y + 0.5 - y) < 0.55);
    const from = at(touch.x0, touch.y0);
    if (touch.far && from >= 0) {
      // A stroke away from an island goes to the next one in that direction.
      const [dx, dy] = [touch.x - touch.x0, touch.y - touch.y0];
      if (Math.hypot(dx, dy) < 0.4) return null;
      const lying = Math.abs(dx) > Math.abs(dy);
      const ahead = lying ? dx > 0 : dy > 0;
      return build(p, s, links.findIndex(([a, b]) => (p.islands[a].y === p.islands[b].y) === lying && (ahead ? a : b) === from));
    }
    // A tap on the water builds between the two islands on both sides.
    let [best, least] = [-1, 0.45];
    links.forEach(([a, b], k) => {
      const [i, j] = [p.islands[a], p.islands[b]];
      const lying = i.y === j.y;
      const inside = lying ? touch.x > i.x + 0.9 && touch.x < j.x + 0.1 : touch.y > i.y + 0.9 && touch.y < j.y + 0.1;
      const d = lying ? Math.abs(touch.y - i.y - 0.5) : Math.abs(touch.x - i.x - 0.5);
      if (inside && d < least) [best, least] = [k, d];
    });
    return build(p, s, best);
  },
  hint(p, s, random) {
    const more = s.flatMap((v, i) => (v > p.solution[i] ? [i] : []));
    const less = s.flatMap((v, i) => (v < p.solution[i] ? [i] : []));
    const list = more.length ? more : less;
    const k = list[Math.floor(random() * list.length)];
    return k === undefined ? null : s.map((v, i) => (i === k ? p.solution[k] : v));
  },
});
export const css = game.css;
export default game.default;
