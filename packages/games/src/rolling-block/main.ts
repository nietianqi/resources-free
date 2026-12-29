import { sketch } from '../sketch/sketch.ts';
import { join, path, poly, rect } from '../sketch/svg.ts';
import { make, roll, solve, solved, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const KEYS = [['ArrowUp', 'w', 'W'], ['ArrowRight', 'd', 'D'], ['ArrowDown', 's', 'S'], ['ArrowLeft', 'a', 'A']];
/** Height of one square of the block on the screen. */
const UP = 0.62;
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.w + 0.6, p.h + 1.7],
  open: (p) => [p.start, 0, 0],
  count: (p, s) => `${s[2]}/${p.steps}`,
  draw(p, s) {
    const place = (i: number): [number, number] => [(i % p.w) + 0.3, Math.floor(i / p.w) + 1.3];
    const [x, y] = place(s[0]);
    const [w, d, tall] = s[1] === 0 ? [1, 1, 2] : s[1] === 1 ? [2, 1, 1] : [1, 2, 1];
    const top = y - tall * UP;
    return join(p.floor, (on, i) => (on ? rect(place(i)[0], place(i)[1] + 0.22, 1, 1, '#4c5a72') : '')) +
      join(p.floor, (on, i) => (on ? rect(place(i)[0] + 0.02, place(i)[1] + 0.02, 0.96, 0.96, (i + Math.floor(i / p.w)) % 2 ? '#c3cddd' : '#d9e0ec', 0.05) : '')) +
      rect(place(p.goal)[0] + 0.06, place(p.goal)[1] + 0.06, 0.88, 0.88, '#1c2433', 0.06, 'stroke="#ffd75a" stroke-width=".08"') +
      `<g class="cheer">${path(poly([[x + 0.04, top + d], [x + w - 0.04, top + d], [x + w - 0.04, y + d - 0.04], [x + 0.04, y + d - 0.04]]) + 'z', '#a8481c')}${rect(x + 0.04, top + 0.04, w - 0.08, d - 0.04, '#e8762c', 0.05)}${rect(x + 0.14, top + 0.12, w - 0.28, 0.12, '#ffffff44', 0.06)}</g>`;
  },
  act(p, s, touch) {
    if (touch.phase !== 'up') return null;
    const lie = s[1];
    const [cx, cy] = [(s[0] % p.w) + 0.3 + (lie === 1 ? 1 : 0.5), Math.floor(s[0] / p.w) + 1.1 + (lie === 2 ? 1 : 0.5)];
    const [dx, dy] = touch.far ? [touch.x - touch.x0, touch.y - touch.y0] : [touch.x - cx, touch.y - cy];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.35) return null;
    const to = roll(p, s, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
    return to && [...to, s[2] + 1];
  },
  key(p, s, key) {
    const dir = KEYS.findIndex((list) => list.includes(key));
    if (dir < 0) return null;
    const to = roll(p, s, dir);
    return to ? [...to, s[2] + 1] : s;
  },
  hint(p, s) {
    const way = solve(p, s.slice(0, 2));
    return way?.length ? [...way[0], s[2] + 1] : null;
  },
});
export const css = game.css;
export default game.default;
