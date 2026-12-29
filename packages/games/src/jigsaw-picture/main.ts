import { SCENES } from '../sketch/scenes.ts';
import { sketch } from '../sketch/sketch.ts';
import { at, join, path, rect } from '../sketch/svg.ts';
import { HIGH, home, make, outline, placed, solved, TRAY, WIDE, type Puzzle } from './logic.ts';
import style from './style.css?inline';

let held = -1;
/** Pieces that were moved last lie on top. */
let order: number[] = [];
let known: unknown = null;
const stack = (p: Puzzle): number[] => {
  if (known !== p) {
    known = p;
    order = Array.from({ length: p.w * p.h }, (_, i) => i);
  }
  return order;
};
const all = (p: Puzzle) => Array.from({ length: p.w * p.h }, (_, i) => i);
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: () => [WIDE + 4, HIGH + TRAY + 4],
  open: (p) => p.start,
  count: (p, s) => `${all(p).filter((i) => placed(p, s, i)).length}/${p.w * p.h}`,
  draw(p, s, touch) {
    const piece = (i: number) => {
      const [x, y] = home(p, i);
      const mine = touch !== null && i === held;
      const line = placed(p, s, i) ? 'stroke="#00000030" stroke-width=".3"' : 'stroke="#fff" stroke-width=".5"';
      return at(s[2 * i], s[2 * i + 1], (placed(p, s, i) ? '' : path(outline(p, i), '#000', 'fill-opacity=".28" transform="translate(.7 1)"')) + `<g clip-path="url(#jp-${i})"><use href="#jp-all" x="${-x}" y="${-y}"/></g>${path(outline(p, i), 'none', line)}`, `class="glide${mine ? ' now' : ''}" data-k="${i}"`);
    };
    const later = stack(p).filter((i) => !placed(p, s, i));
    return `<defs><g id="jp-all">${SCENES[p.scene]()}</g>${join(all(p), (i) => `<clipPath id="jp-${i}">${path(outline(p, i), '#000')}</clipPath>`)}</defs><g transform="translate(2 2)">` +
      rect(-1.5, -1.5, WIDE + 3, HIGH + 3, '#7a5a3a', 1.5) + rect(0, 0, WIDE, HIGH, '#e9dfcb') + '<use href="#jp-all" opacity=".13"/>' + rect(-1.5, HIGH + 3, WIDE + 3, TRAY - 1.5, '#00000022', 2) +
      join([...all(p).filter((i) => placed(p, s, i)), ...later], piece) + '</g>';
  },
  act(p, s, touch) {
    const [pw, ph] = [WIDE / p.w, HIGH / p.h];
    const [x, y] = [touch.x - 2, touch.y - 2];
    if (touch.phase === 'down') {
      held = stack(p).findLast((i) => !placed(p, s, i) && x >= s[2 * i] && y >= s[2 * i + 1] && x <= s[2 * i] + pw && y <= s[2 * i + 1] + ph) ?? -1;
      if (held >= 0) order = [...order.filter((i) => i !== held), held];
      return null;
    }
    if (held < 0) return null;
    const put = (a: number, b: number) => s.map((v, k) => (k === 2 * held ? a : k === 2 * held + 1 ? b : v));
    const round = (v: number, high: number) => Math.round(Math.min(high, Math.max(0, v)) * 10) / 10;
    const [a, b] = [round(touch.first[2 * held] + touch.x - touch.x0, WIDE - pw), round(touch.first[2 * held + 1] + touch.y - touch.y0, HIGH + TRAY - ph)];
    const [hx, hy] = home(p, held);
    if (touch.phase === 'up' && Math.hypot(a - hx, b - hy) < Math.min(pw, ph) * 0.35) return put(hx, hy);
    return touch.phase === 'move' ? put(a, b) : null;
  },
  hint(p, s, random) {
    const open = all(p).filter((i) => !placed(p, s, i));
    if (!open.length) return null;
    const pick = open[Math.floor(random() * open.length)];
    return s.map((v, k) => (k >> 1 === pick ? home(p, pick)[k % 2] : v));
  },
});
export const css = game.css;
export default game.default;
