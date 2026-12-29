import { sketch, type Touch } from '../sketch/sketch.ts';
import { COLORS, join, rect, sheet, text } from '../sketch/svg.ts';
import { boxes, covers, make, place, right, solved, type Box, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const drawn = (p: Puzzle, touch: Touch): Box => {
  const clamp = (v: number) => Math.min(p.size - 1, Math.max(0, Math.floor(v)));
  const [a, b, c, d] = [touch.x0, touch.x, touch.y0, touch.y].map(clamp);
  return [Math.min(a, b), Math.min(c, d), Math.abs(a - b) + 1, Math.abs(c - d) + 1];
};
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size, p.size],
  open: () => [],
  draw(p, s, touch) {
    const room = (box: Box, fill: string, more = '') => rect(box[0] + 0.05, box[1] + 0.05, box[2] - 0.1, box[3] - 0.1, fill, 0.12, more);
    const now = touch && drawn(p, touch);
    return sheet(p.size, p.size) +
      join(boxes(s), (box) => room(box, right(p, box) ? COLORS[(box[0] * 5 + box[1] * 3 + box[2]) % COLORS.length] : '#8b8577', `class="cheer" fill-opacity="${right(p, box) ? 0.55 : 0.3}" stroke="#3a352b" stroke-width=".07"`)) +
      (now ? room(now, 'var(--own)', 'fill-opacity=".3" stroke="var(--own)" stroke-width=".08"') + (touch.far ? text(touch.x < p.size / 2 ? p.size - 0.5 : 0.5, touch.y < p.size / 2 ? p.size - 0.5 : 0.5, 0.5, now[2] * now[3], 'class="size"') : '') : '') +
      join(p.clues, (c) => text(c.x + 0.5, c.y + 0.52, 0.5, c.n));
  },
  act(p, s, touch) {
    if (touch.phase !== 'up') return null;
    if (touch.far) return place(s, drawn(p, touch));
    const [x, y] = [Math.floor(touch.x), Math.floor(touch.y)];
    if (x < 0 || y < 0 || x >= p.size || y >= p.size) return null;
    const hit = boxes(s).find((box) => covers(box, x, y));
    return hit ? boxes(s).filter((box) => box !== hit && String(box) !== String(hit)).flat() : place(s, [x, y, 1, 1]);
  },
  hint(p, s, random) {
    const now = new Set(boxes(s).map(String));
    const open = p.solution.filter((box) => !now.has(String(box)));
    return open.length ? place(s, open[Math.floor(random() * open.length)]) : null;
  },
});
export const css = game.css;
export default game.default;
