import { desk } from '../desk/desk.ts';
import { art, box, die, row, tap, text } from '../desk/part.ts';
import { act, field, HOME, make, moves, SAFE, START, stuck, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { you: 'You', them: 'Computer', roll: 'Roll', pick: 'Tap a red piece to move it.', theirs: 'The computer is playing.', yours: 'Your turn: roll the die.', stuck: 'No piece can move.', six: 'A six brings out a new piece.', piece: 'Piece' },
  zh: { you: '你', them: '电脑', roll: '掷骰子', pick: '点一枚红色棋子移动。', theirs: '电脑正在走。', yours: '轮到你了，掷骰子。', stuck: '没有棋子能走。', six: '掷出 6 才能出子。', piece: '棋子' },
  ja: { you: 'あなた', them: 'コンピューター', roll: '振る', pick: '動かす赤いコマをタップします。', theirs: 'コンピューターの番です。', yours: 'あなたの番です。振りましょう。', stuck: '動かせるコマがありません。', six: '6が出るとコマを出せます。', piece: 'コマ' },
  es: { you: 'Tú', them: 'Computadora', roll: 'Tirar', pick: 'Toca una ficha roja para moverla.', theirs: 'Juega la computadora.', yours: 'Tu turno: tira el dado.', stuck: 'Ninguna ficha puede moverse.', six: 'Con un seis sale una ficha.', piece: 'Ficha' },
  pt: { you: 'Você', them: 'Computador', roll: 'Rolar', pick: 'Toque em uma peça vermelha para mover.', theirs: 'O computador está jogando.', yours: 'Sua vez: role o dado.', stuck: 'Nenhuma peça pode andar.', six: 'Com um seis sai uma peça.', piece: 'Peça' },
};
const C = 24;
/** The 52 fields around the cross, from the start field at the bottom. */
const WAY: [number, number][] = [];
{
  const add = (x: number, y: number, dx: number, dy: number, n: number) => {
    for (let i = 0; i < n; i++) WAY.push([x + dx * i, y + dy * i]);
  };
  add(6, 13, 0, -1, 5); add(5, 8, -1, 0, 6); add(0, 7, 0, -1, 2); add(1, 6, 1, 0, 5); add(6, 5, 0, -1, 6); add(7, 0, 1, 0, 2); add(8, 1, 0, 1, 5); add(9, 6, 1, 0, 6); add(14, 7, 0, 1, 2); add(13, 8, -1, 0, 5); add(8, 9, 0, 1, 6); add(7, 14, -1, 0, 2);
}
const COLOR = ['#e0414d', '#f2b632', '#3fa35f', '#3b82d6'];
const YARD: [number, number][] = [[0, 9], [9, 0]];
/** Middle of the field on which a piece stands. */
export function spot(side: number, at: number, i: number): [number, number] {
  if (at < 0) return [(YARD[side][0] + 2 + (i % 2) * 2) * C, (YARD[side][1] + 2 + Math.floor(i / 2) * 2) * C];
  if (at > 50) return [7.5 * C, (side ? at - 49.5 : 64.5 - at) * C];
  const [x, y] = WAY[field(side, at)];
  return [(x + 0.5) * C, (y + 0.5) * C];
}
const board = (() => {
  const cell = (x: number, y: number, fill: string) => `<rect x="${x * C + 0.7}" y="${y * C + 0.7}" width="${C - 1.4}" height="${C - 1.4}" rx="4" fill="${fill}"/>`;
  let out = `<rect width="360" height="360" rx="14" fill="#f4efe2"/>`;
  // Yards: red at the bottom left (the player), green at the top right (the computer).
  for (const [x, y, k] of [[0, 9, 0], [0, 0, 1], [9, 0, 2], [9, 9, 3]]) {
    const used = k === 0 || k === 2;
    out += `<rect x="${x * C + 3}" y="${y * C + 3}" width="${6 * C - 6}" height="${6 * C - 6}" rx="16" fill="${COLOR[k]}" opacity="${used ? 1 : 0.35}"/><rect x="${(x + 1) * C}" y="${(y + 1) * C}" width="${4 * C}" height="${4 * C}" rx="14" fill="#fffaf0"/>`;
    if (used) for (let i = 0; i < 4; i++) out += `<circle cx="${(x + 2 + (i % 2) * 2) * C}" cy="${(y + 2 + Math.floor(i / 2) * 2) * C}" r="13" fill="${COLOR[k]}" opacity="0.28"/>`;
  }
  WAY.forEach(([x, y], f) => {
    out += cell(x, y, f === START[0] ? COLOR[0] : f === START[1] ? COLOR[2] : '#ffffff');
    if (SAFE.includes(f) && !START.includes(f)) out += `<path d="M12 4l2.400 5 5.600.7-4.100 3.900 1.100 5.400L12 16.300 7 19l1.100-5.400L4 9.700 9.600 9z" transform="translate(${x * C} ${y * C})" fill="#b9b2a0"/>`;
  });
  for (let i = 1; i < 6; i++) out += cell(7, 14 - i, COLOR[0]) + cell(7, i, COLOR[2]) + cell(i, 7, '#ece4cf') + cell(14 - i, 7, '#ece4cf');
  const [a, b, m] = [6 * C, 9 * C, 7.5 * C];
  return `${out}<path d="M${a} ${b}L${m} ${m}L${b} ${b}Z" fill="${COLOR[0]}"/><path d="M${a} ${a}L${m} ${m}L${b} ${a}Z" fill="${COLOR[2]}"/><path d="M${a} ${a}L${m} ${m}L${a} ${b}Z" fill="#e6dcc3"/><path d="M${b} ${a}L${m} ${m}L${b} ${b}Z" fill="#e6dcc3"/>`;
})();
const PIECE = (color: string) => `<circle cx="14" cy="15.500" r="11" fill="#0005"/><circle cx="14" cy="14" r="11" fill="${color}" stroke="#fff" stroke-width="2.500"/><circle cx="14" cy="14" r="5" fill="#fff7"/>`;
const game = desk<State>({
  width: 360, height: 500, make, act, tick, css: style, words, levels: true, unit: 'streak',
  stats: (s, w) => [0, 1].map((i) => [i ? 'computer' : 'you', `${s.at[i].filter((a) => a === HOME).length}/4`, i ? w.them : w.you]),
  key: (s, key) => (key === ' ' || key === 'Enter' ? 'roll' : /^[1-4]$/.test(key) ? `p${Number(key) - 1}` : undefined),
  view(s, w) {
    const free = s.turn ? [] : s.die ? moves(s) : [];
    const piece = (side: number, i: number) => {
      const at = s.at[side][i];
      const [x, y] = spot(side, at, i);
      // Pieces on one field stand a little apart.
      const same = s.at[side].map((a, k) => [a, k]).filter(([a]) => a === at && a >= 0).map(([, k]) => k);
      const shift = same.length > 1 ? (same.indexOf(i) - (same.length - 1) / 2) * 7 : 0;
      const more = { style: `left:${x + shift}px;top:${y}px`, label: `${side ? w.them : w.you}: ${w.piece} ${i + 1}` };
      return side ? art('piece', '0 0 28 28', PIECE('#2f8a4e'), more) : art(`piece${free.includes(i) ? ' can' : ''}`, '0 0 28 28', PIECE('#d62f3d'), { ...more, off: !free.includes(i) });
    };
    return [
      box('field', [art('art', '0 0 360 360', board), ...[0, 1, 2, 3].map((i) => piece(1, i)), ...[0, 1, 2, 3].map((i) => ({ ...piece(0, i), act: `p${i}` }))]),
      text('note', s.turn ? w.theirs : !s.die ? (s.at[0].every((a) => a < 0 || a === HOME) ? w.six : w.yours) : stuck(s) ? w.stuck : w.pick),
      row(die(s.die, { c: `die ${s.turn ? 'green' : 'red'}` }), tap('roll', w.roll, 'go', { off: !!s.turn || !!s.die })),
    ];
  },
});

export default game.default;
export const { css } = game;
