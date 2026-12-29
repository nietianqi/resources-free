import { sketch } from '../sketch/sketch.ts';
import { at, COLORS, join, rect } from '../sketch/svg.ts';
import { best, make, move, solved, top, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const H = 11;
const pegAt = (x: number) => Math.min(2, Math.max(0, Math.floor((x - 0.5) / 6)));
let from = -1;
const game = sketch<Puzzle>({
  make, solved, css: style, loose: 1,
  size: () => [19, H],
  open: (p) => [...Array(p.disks).fill(0), -1],
  draw(p, s, touch) {
    const mid = (peg: number) => 3.5 + peg * 6;
    const chosen = touch && from >= 0 ? from : s[p.disks];
    const high = Math.min(1.1, 7.2 / p.disks);
    return rect(0.3, H - 1, 18.4, 0.7, '#7a4d2a', 0.2) + join([0, 1, 2], (peg) => rect(mid(peg) - 0.18, 2, 0.36, H - 3, peg === 2 ? '#e2b04a' : '#8f5f38', 0.18)) +
      join(Array.from({ length: p.disks }, (_, i) => i), (i) => {
        const peg = s[i];
        const below = s.slice(i + 1, p.disks).filter((v) => v === peg).length;
        const wide = 1.7 + (i * 3.8) / (p.disks - 1);
        const lifted = chosen === peg && top(p, s, peg) === i;
        const [x, y] = lifted && touch?.far ? [touch.x, Math.max(0.8, touch.y)] : [mid(peg), lifted ? 0.9 : H - 1 - (below + 0.5) * high];
        return at(x, y, rect(-wide / 2, -high / 2 + 0.04, wide, high - 0.08, COLORS[(i * 5 + 1) % COLORS.length], high / 2.4, 'class="cheer"') + rect(-wide / 2 + 0.3, -high / 2 + 0.16, wide - 0.6, high * 0.18, '#ffffff55', 0.08), lifted && touch?.far ? 'class="glide now"' : 'class="glide"');
      });
  },
  act(p, s, touch) {
    const peg = pegAt(touch.x);
    if (touch.phase === 'down') {
      from = top(p, s, peg) < 0 ? -1 : peg;
      return null;
    }
    if (touch.phase !== 'up') return null;
    const start = from;
    from = -1;
    if (touch.far && start >= 0 && peg !== start) return move(p, s, start, peg);
    // Two taps do the same: first the peg to take from, then the one to go to.
    const chosen = s[p.disks];
    const next = chosen >= 0 ? move(p, s, chosen, peg) : null;
    return next ?? s.map((v, i) => (i === p.disks ? (chosen === peg || start < 0 ? -1 : peg) : v));
  },
  key(p, s, key) {
    const peg = ['1', '2', '3'].indexOf(key);
    if (peg < 0) return null;
    const chosen = s[p.disks];
    return (chosen >= 0 ? move(p, s, chosen, peg) : null) ?? s.map((v, i) => (i === p.disks ? (chosen === peg || top(p, s, peg) < 0 ? -1 : peg) : v));
  },
  hint(p, s) {
    const way = best(p, s);
    return way && move(p, s, ...way);
  },
});
export const css = game.css;
export default game.default;
