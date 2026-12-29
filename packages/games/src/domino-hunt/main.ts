import { sketch } from '../sketch/sketch.ts';
import { join, rect, sheet, text } from '../sketch/svg.ts';
import { beside } from '../puzzle/solver.ts';
import { link, make, pairKey, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.w, p.h + 0.3 + Math.ceil(((p.top + 1) * (p.top + 2)) / 2 / (p.w * 1.5)) * 0.42],
  open: (p) => p.cells.map(() => -1),
  count: (p, s) => `${s.filter((v) => v >= 0).length / 2}/${s.length / 2}`,
  draw(p, s) {
    const times = new Map<number, number>();
    s.forEach((v, i) => v > i && times.set(pairKey(p.cells[i], p.cells[v]), (times.get(pairKey(p.cells[i], p.cells[v])) ?? 0) + 1));
    const set: [number, number][] = [];
    for (let a = 0; a <= p.top; a++) for (let b = a; b <= p.top; b++) set.push([a, b]);
    const line = Math.floor(p.w * 1.5);
    return sheet(p.w, p.h) +
      join(s, (v, i) => {
        if (v < i) return '';
        const [x, y] = [i % p.w, Math.floor(i / p.w)];
        const lying = v === i + 1;
        const twice = times.get(pairKey(p.cells[i], p.cells[v]))! > 1;
        return rect(x + 0.06, y + 0.06, lying ? 1.88 : 0.88, lying ? 0.88 : 1.88, twice ? '#f3b6b1' : '#ffe59a', 0.16, 'class="cheer" stroke="#7b6a3a" stroke-width=".05"') +
          (lying ? rect(x + 0.985, y + 0.2, 0.03, 0.6, '#7b6a3a') : rect(x + 0.2, y + 0.985, 0.6, 0.03, '#7b6a3a'));
      }) +
      join(p.cells, (n, i) => text((i % p.w) + 0.5, Math.floor(i / p.w) + 0.52, 0.5, n)) +
      // The whole set below the board. Dominoes that are found fade.
      join(set, ([a, b], k) => {
        const [x, y] = [((k % line) + 0.5) * (p.w / line), p.h + 0.4 + Math.floor(k / line) * 0.42];
        const n = times.get(pairKey(a, b)) ?? 0;
        return rect(x - 0.3, y - 0.17, 0.6, 0.34, n > 1 ? '#d1343f' : '#fff', 0.08, `fill-opacity="${n === 1 ? 0.12 : 0.9}"`) + text(x, y + 0.01, 0.24, `${a}|${b}`, n === 1 ? 'opacity=".4" style="fill:#fff"' : '');
      });
  },
  act(p, s, touch) {
    if (touch.phase !== 'up') return null;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : Math.floor(y) * p.w + Math.floor(x));
    const a = at(touch.x0, touch.y0);
    if (a < 0) return null;
    if (touch.far && at(touch.x, touch.y) !== a) {
      const b = at(touch.x, touch.y);
      return beside(a, p.w, p.h).includes(b) ? link(s, a, b) : null;
    }
    // A tap joins the square with the neighbour behind the closest side.
    const [dx, dy] = [touch.x0 - Math.floor(touch.x0) - 0.5, touch.y0 - Math.floor(touch.y0) - 0.5];
    if (s[a] >= 0) return link(s, a, s[a]);
    const b = Math.abs(dx) > Math.abs(dy) ? at(touch.x0 + Math.sign(dx), touch.y0) : at(touch.x0, touch.y0 + Math.sign(dy));
    return b < 0 ? null : link(s, a, b);
  },
  hint(p, s, random) {
    const open = p.solution.flatMap((v, i) => (s[i] !== v ? [i] : []));
    if (!open.length) return null;
    const wrong = open.filter((i) => s[i] >= 0);
    const i = (wrong.length ? wrong : open)[Math.floor(random() * (wrong.length || open.length))];
    return link(s, i, p.solution[i]);
  },
});
export const css = game.css;
export default game.default;
