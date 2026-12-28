import { gridGame } from '../puzzle/board.ts';
import { layer, middle } from '../puzzle/draw.ts';
import { make, type Thermometers } from './logic.ts';
import style from './style.css?inline';

const game = gridGame<Thermometers>({
  make, css: style, input: 'cycle', counts: true, sizes: { easy: '5 × 5', medium: '7 × 7', hard: '9 × 9' },
  wrong(p, values) {
    const out = new Set<number>();
    for (const tube of p.tubes) tube.forEach((b, k) => values[b] === 1 && tube.slice(0, k).some((a) => values[a] === 0) && out.add(b));
    return out;
  },
  decorate(p, board) {
    const svg = layer(board, p.w, p.h);
    svg.innerHTML = p.tubes.map((tube) => {
      const line = 'M' + tube.map((i) => middle(i, p.w)).join('L');
      const [x, y] = middle(tube[0], p.w).split(' ');
      return `<path d="${line}" class="glass"/><circle cx="${x}" cy="${y}" r="3.900" class="bulb"/><path d="${line}" class="inside"/><path class="hot"/><circle cx="${x}" cy="${y}" r="2.900" class="core"/>`;
    }).join('');
  },
  status(p, values, board) {
    const hot = board.querySelectorAll('.hot');
    const core = board.querySelectorAll('.core');
    p.tubes.forEach((tube, k) => {
      // Every marked cell is drawn towards the bulb, so a gap shows as a gap.
      hot[k].setAttribute('d', tube.map((i, n) => (values[i] === 1 && n ? `M${middle(tube[n - 1], p.w)}L${middle(i, p.w)}` : '')).join(''));
      core[k].classList.toggle('on', values[tube[0]] === 1);
    });
  },
});
export const css = game.css;
export default game.default;
