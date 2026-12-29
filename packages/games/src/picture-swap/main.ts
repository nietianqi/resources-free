import { SCENES } from '../sketch/scenes.ts';
import { sketch } from '../sketch/sketch.ts';
import { join, rect } from '../sketch/svg.ts';
import { make, right, solved, swap, turn, turns, type Puzzle } from './logic.ts';
import style from './style.css?inline';

/** The middle 90 x 90 of a picture. */
const SIDE = 90;
let held = -1;
const place = (p: Puzzle, x: number, y: number) => {
  const [a, b] = [Math.floor((x - 2) / (SIDE / p.size)), Math.floor((y - 2) / (SIDE / p.size))];
  return a < 0 || b < 0 || a >= p.size || b >= p.size ? -1 : b * p.size + a;
};
const game = sketch<Puzzle>({
  make, solved, css: style, loose: 1,
  size: () => [SIDE + 4, SIDE + 4],
  open: (p) => p.start,
  count: (p, s) => `${s.slice(0, p.size ** 2).filter((_, i) => right(p, s, i)).length}/${p.size ** 2}`,
  draw(p, s, touch) {
    const [n, t] = [p.size ** 2, SIDE / p.size];
    const chosen = s[2 * n];
    const tiles = Array.from({ length: n }, (_, v) => v);
    const moving = touch?.far && held >= 0 ? s[held] : -1;
    return `<defs><g id="ps-all">${SCENES[p.scene]()}</g>${join(tiles, (v) => `<clipPath id="ps-${v}">${rect(-t / 2 + 0.2, -t / 2 + 0.2, t - 0.4, t - 0.4, '#000', t * 0.05)}</clipPath>`)}</defs>${rect(0.5, 0.5, SIDE + 3, SIDE + 3, '#5b4430', 1.5)}<g transform="translate(2 2)">` +
      join(moving >= 0 ? [...tiles.filter((v) => v !== moving), moving] : tiles, (v) => {
        const i = s.indexOf(v);
        const mine = v === moving;
        const [x, y] = mine ? [touch!.x - 2, touch!.y - 2] : [((i % p.size) + 0.5) * t, (Math.floor(i / p.size) + 0.5) * t];
        return `<g style="transform:translate(${x}px,${y}px) rotate(${s[n + i] * 90}deg)" class="glide${mine ? ' now' : ''}" data-k="${v}"><g clip-path="url(#ps-${v})"><use href="#ps-all" x="${-15 - ((v % p.size) + 0.5) * t}" y="${-(Math.floor(v / p.size) + 0.5) * t}"/></g>${rect(-t / 2 + 0.2, -t / 2 + 0.2, t - 0.4, t - 0.4, 'none', t * 0.05, chosen === i || mine ? 'stroke="#ffe04a" stroke-width="1.4"' : 'stroke="#fff" stroke-opacity=".5" stroke-width=".3"')}</g>`;
      }) + '</g>';
  },
  act(p, s, touch) {
    if (touch.phase === 'down') held = place(p, touch.x, touch.y);
    if (touch.phase !== 'up') return null;
    const from = held;
    held = -1;
    const to = place(p, touch.x, touch.y);
    if (from < 0 || to < 0) return null;
    if (touch.far && to !== from) return swap(p, s, from, to);
    const chosen = s.at(-1)!;
    // A second tap on the same tile turns it, or lets go of it when nothing is turned.
    if (chosen === to) return turns(p) ? [...turn(p, s, to).slice(0, -1), to] : [...s.slice(0, -1), -1];
    return chosen >= 0 ? swap(p, s, chosen, to) : [...s.slice(0, -1), to];
  },
  hint(p, s, random) {
    const n = p.size ** 2;
    const open = Array.from({ length: n }, (_, i) => i).filter((i) => !right(p, s, i));
    if (!open.length) return null;
    const i = open[Math.floor(random() * open.length)];
    const out = s[i] === i ? [...s] : swap(p, s, i, s.indexOf(i));
    out[n + i] = 0;
    return out;
  },
});
export const css = game.css;
export default game.default;
