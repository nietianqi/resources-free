import { sketch } from '../sketch/sketch.ts';
import { join, path, poly, rect, stroke } from '../sketch/svg.ts';
import { beam, lit, make, solved, STEP, type Puzzle } from './logic.ts';
import style from './style.css?inline';

const BEAMS = ['#ff4d5e', '#38d4ff', '#7dff6a'];
const game = sketch<Puzzle>({
  make, solved, css: style,
  size: (p) => [p.size, p.size],
  open: (p) => p.start,
  count: (p, s) => `${p.gems.filter((g) => lit(p, s).has(g)).length}/${p.gems.length}`,
  draw(p, s) {
    const n = p.size;
    const at = (i: number): [number, number] => [i % n, Math.floor(i / n)];
    const mid = (i: number): [number, number] => [(i % n) + 0.5, Math.floor(i / n) + 0.5];
    const on = lit(p, s);
    return rect(0, 0, n, n, '#141728', 0.1) + stroke(join(Array.from({ length: n - 1 }, (_, i) => i + 1), (k) => `M${k} 0v${n}M0 ${k}h${n}`), '#262b47', 0.03) +
      join(p.walls, (i) => rect(at(i)[0] + 0.06, at(i)[1] + 0.06, 0.88, 0.88, '#4b5170', 0.1)) +
      join(p.mirrors, (i) => rect(at(i)[0] + 0.05, at(i)[1] + 0.05, 0.9, 0.9, '#232a4a', 0.14)) +
      join(p.lamps, (lamp, k) => {
        const way = beam(p, s, k);
        const points = way.map(mid);
        // The beam goes on to the edge of the last square.
        const [a, b] = [way.at(-2) ?? -1, way.at(-1)!];
        let dir = a < 0 ? lamp.dir : STEP.findIndex(([dx, dy]) => mid(a)[0] + dx === mid(b)[0] && mid(a)[1] + dy === mid(b)[1]);
        const m = p.mirrors.indexOf(b);
        if (m >= 0) dir = s[m] ? [1, 0, 3, 2][dir] : [3, 2, 1, 0][dir];
        points.push([mid(b)[0] + STEP[dir][0] / 2, mid(b)[1] + STEP[dir][1] / 2]);
        return stroke(poly(points), BEAMS[k], 0.2, 'stroke-opacity=".25"') + stroke(poly(points), BEAMS[k], 0.07, 'class="cheer"');
      }) +
      join(p.mirrors, (i, k) => `<g style="transform:translate(${mid(i)[0]}px,${mid(i)[1]}px) rotate(${s[k] ? 45 : -45}deg)" class="turn">${rect(-0.42, -0.06, 0.84, 0.12, '#dff3ff', 0.05, 'stroke="#7fa5c4" stroke-width=".03"')}</g>`) +
      join(p.gems, (i) => path(`M${mid(i)[0]} ${mid(i)[1] - 0.3}l.27 .3l-.27 .3l-.27 -.3z`, on.has(i) ? '#ffe04a' : '#6a5f3a', `stroke="${on.has(i) ? '#fff' : '#a08f55'}" stroke-width=".05"`)) +
      join(p.lamps, (lamp, k) => `<g transform="translate(${mid(lamp.at).join(' ')}) rotate(${lamp.dir * 90})">${rect(-0.36, -0.28, 0.6, 0.56, '#e9ecf5', 0.12)}${rect(0.2, -0.14, 0.2, 0.28, BEAMS[k], 0.05)}</g>`);
  },
  act(p, s, touch) {
    if (touch.phase !== 'down') return null;
    const k = p.mirrors.indexOf(Math.floor(touch.y) * p.size + Math.floor(touch.x));
    return k < 0 ? null : s.map((v, i) => (i === k ? 1 - v : v));
  },
  hint(p, s, random) {
    // Mirrors on the beams of the solution matter, the others do not.
    const used = new Set(p.lamps.flatMap((_, k) => beam(p, p.solution, k)));
    const list = s.flatMap((v, i) => (v !== p.solution[i] && used.has(p.mirrors[i]) ? [i] : []));
    const pick = list[Math.floor(random() * list.length)];
    return pick === undefined ? null : s.map((v, i) => (i === pick ? p.solution[i] : v));
  },
});
export const css = game.css;
export default game.default;
