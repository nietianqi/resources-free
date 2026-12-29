import { sketch } from '../sketch/sketch.ts';
import { disc, join, sheet, stroke, text } from '../sketch/svg.ts';
import { make, rings, solved, touching, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size + 0.8, p.size + 0.8],
  open: (p) => p.solution.map(() => -1),
  draw(p, s) {
    const n = p.size;
    const bad = new Set(rings(n, s));
    const line = (i: number) => {
      const [x, y] = [i % n, Math.floor(i / n)];
      return s[i] < 0 ? '' : s[i] ? `M${x + 0.1} ${y + 0.1}l.8 .8` : `M${x + 0.9} ${y + 0.1}l-.8 .8`;
    };
    return `<g transform="translate(.4 .4)">${sheet(n, n)}` +
      stroke(join(s, (_, i) => (bad.has(i) ? '' : line(i))), 'var(--own)', 0.13, 'class="cheer"') + stroke(join(s, (_, i) => (bad.has(i) ? line(i) : '')), 'var(--bad)', 0.13) +
      join(p.clue, (c, i) => {
        if (c === null) return '';
        const [x, y] = [i % (n + 1), Math.floor(i / (n + 1))];
        const near = touching(n, i);
        const on = near.filter(([cell, v]) => s[cell] === v).length;
        const open = near.filter(([cell]) => s[cell] < 0).length;
        const state = on > c || on + open < c ? '#ffb9b2' : on === c && !open ? '#cdc6b4' : '#ffe59a';
        return disc(x, y, 0.27, state, 'stroke="#4a4437" stroke-width=".04"') + text(x, y + 0.015, 0.36, c);
      }) + '</g>';
  },
  act(p, s, touch) {
    if (touch.phase !== 'down') return null;
    const [x, y] = [Math.floor(touch.x - 0.4), Math.floor(touch.y - 0.4)];
    if (x < 0 || y < 0 || x >= p.size || y >= p.size) return null;
    const i = y * p.size + x;
    // Open, then \, then /, then open again. The right button goes the other way round.
    const next = s[i] < 0 ? (touch.cross ? 0 : 1) : touch.cross ? (s[i] === 0 ? 1 : -1) : s[i] === 1 ? 0 : -1;
    return s.map((v, k) => (k === i ? next : v));
  },
  hint(p, s, random) {
    const wrong = s.flatMap((v, i) => (v >= 0 && v !== p.solution[i] ? [i] : []));
    const open = s.flatMap((v, i) => (v < 0 ? [i] : []));
    const list = wrong.length ? wrong : open;
    const pick = list[Math.floor(random() * list.length)];
    return pick === undefined ? null : s.map((v, i) => (i === pick ? p.solution[i] : v));
  },
});
export const css = game.css;
export default game.default;
