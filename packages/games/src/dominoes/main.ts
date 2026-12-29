import { desk } from '../desk/desk.ts';
import { art, box, dots, row, tap, text, type Part } from '../desk/part.ts';
import { act, can, ends, fits, GOAL, make, tick, type State, type Tile } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { you: 'You', them: 'Computer', draw: 'Draw', pass: 'Pass', next: 'Next round', yours: 'Your turn: tap a tile that fits.', none: 'No tile fits.', which: 'At which end?', theirs: 'The computer is thinking.', stock: 'Stock', left: 'Tiles', won: 'You win this round:', lost: 'The computer wins this round:', tie: 'Nobody scores.' },
  zh: { you: '你', them: '电脑', draw: '摸牌', pass: '过', next: '下一轮', yours: '轮到你了，点一张能接上的牌。', none: '没有能接的牌。', which: '接在哪一头？', theirs: '电脑正在思考。', stock: '牌堆', left: '手牌', won: '本轮你赢了：', lost: '本轮电脑赢了：', tie: '本轮都不得分。' },
  ja: { you: 'あなた', them: 'コンピューター', draw: '引く', pass: 'パス', next: '次の回へ', yours: 'つながる牌をタップしましょう。', none: '出せる牌がありません。', which: 'どちらの端に置きますか？', theirs: 'コンピューターが考えています。', stock: '山札', left: '手札', won: 'この回はあなたの勝ち：', lost: 'この回はコンピューターの勝ち：', tie: 'どちらも得点なし。' },
  es: { you: 'Tú', them: 'Computadora', draw: 'Robar', pass: 'Pasar', next: 'Otra ronda', yours: 'Tu turno: toca una ficha que encaje.', none: 'Ninguna ficha encaja.', which: '¿En qué extremo?', theirs: 'La computadora está pensando.', stock: 'Pozo', left: 'Fichas', won: 'Ganas la ronda:', lost: 'La computadora gana la ronda:', tie: 'Nadie suma.' },
  pt: { you: 'Você', them: 'Computador', draw: 'Comprar', pass: 'Passar', next: 'Outra rodada', yours: 'Sua vez: toque em uma peça que encaixe.', none: 'Nenhuma peça encaixa.', which: 'Em qual ponta?', theirs: 'O computador está pensando.', stock: 'Monte', left: 'Peças', won: 'Você vence a rodada:', lost: 'O computador vence a rodada:', tie: 'Ninguém pontua.' },
};
const half = (n: number, x: number, y: number) => `<g transform="translate(${x} ${y})">${dots(n)}</g>`;
const upright = ([a, b]: Tile) => `<rect x="1.500" y="1.500" width="97" height="201" rx="14" fill="#fffdf4" stroke="#b9ae92" stroke-width="3"/>${half(a, 0, 0)}<path d="M12 102h76" stroke="#b9ae92" stroke-width="4"/>${half(b, 0, 104)}`;
const flat = ([a, b]: Tile) => `<rect x="1.500" y="1.500" width="201" height="97" rx="14" fill="#fffdf4" stroke="#b9ae92" stroke-width="3"/>${half(a, 0, 0)}<path d="M102 12v76" stroke="#b9ae92" stroke-width="4"/>${half(b, 104, 0)}`;
const WIDE = 7;
/** The chain winds through the rows. The first tile stays in the middle one. */
export function snake(s: State): Part {
  const rows = new Map<number, Part[]>();
  s.chain.forEach((tile, i) => {
    const at = i - s.first + 3;
    const line = Math.floor(at / WIDE);
    const back = Math.abs(line) % 2 === 1;
    const edge = i === 0 || i === s.chain.length - 1;
    const part = tile[0] === tile[1] ? art(`link up${edge ? ' edge' : ''}`, '0 0 100 204', upright(tile)) : art(`link${edge ? ' edge' : ''}`, '0 0 204 100', flat(back ? [tile[1], tile[0]] : tile));
    const list = rows.get(line) ?? [];
    if (back) list.unshift(part);
    else list.push(part);
    rows.set(line, list);
  });
  const lines = [...rows.keys()].sort((a, b) => a - b);
  // A full row reaches both sides, any other one starts where the row before it ended.
  const side = (line: number): string => {
    if (rows.get(line)!.length === WIDE) return 'full';
    if (line) return (line > 0) === (line % 2 === 0) ? 'west' : 'east';
    return lines.length === 1 ? '' : rows.has(-1) ? 'west' : 'east';
  };
  return box('chain', lines.map((line) => box(`links ${side(line)}`, rows.get(line)!)));
}
const game = desk<State>({
  width: 360, height: 560, make, act, tick, css: style, words, levels: true, unit: 'streak',
  stats: () => [['goal', GOAL]],
  detail: (s, w) => `${w.you} ${s.points[0]} : ${s.points[1]} ${w.them}`,
  view(s, w) {
    const mine = !s.turn && s.phase === 'play';
    const e = ends(s);
    const say = s.phase === 'end' ? (s.gain ? `${s.gain > 0 ? w.won : w.lost} +${Math.abs(s.gain)}` : w.tie) : s.turn ? w.theirs : s.held >= 0 ? w.which : can(s) ? w.yours : w.none;
    return [
      box('sides', [0, 1].map((i) => box(`side${s.turn === i && s.phase === 'play' ? ' on' : ''}`, [text('who', i ? `${w.them} · ${w.left} ${s.hands[1].length}` : w.you), text('points', s.points[i])]))),
      box('felt', [snake(s)]),
      text('note', say),
      s.phase === 'end' ? row(tap('next', w.next, 'go', { off: s.over }))
        : s.held >= 0 && e ? row(tap('e0', `← ${e[0]}`, 'go'), tap('e1', `${e[1]} →`, 'go'))
          : row(text('note', `${w.stock}: ${s.stock.length}`), tap('draw', s.stock.length ? w.draw : w.pass, 'soft', { off: !mine || can(s) })),
      box(`hand${s.hands[0].length > 14 ? ' many' : ''}`, s.hands[0].map((t, i) => art(`bone${s.held === i ? ' held' : ''}`, '0 0 100 204', upright(t), { act: `h${i}`, off: !mine || !fits(s, t).length, label: `${t[0]}–${t[1]}` } as Partial<Part>))),
    ];
  },
});

export default game.default;
export const { css } = game;
