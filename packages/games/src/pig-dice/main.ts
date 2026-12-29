import { desk } from '../desk/desk.ts';
import { box, clock, die, row, tap, text } from '../desk/part.ts';
import { act, GOAL, make, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { you: 'You', them: 'Computer', roll: 'Roll', hold: 'Keep', pot: 'This turn', one: 'A one! The turn is lost.', yours: 'Roll again or keep your points?', theirs: 'The computer is rolling.' },
  zh: { you: '你', them: '电脑', roll: '掷骰子', hold: '收下', pot: '本轮', one: '掷出 1，本轮得分清零。', yours: '继续掷，还是收下分数？', theirs: '电脑正在掷骰子。' },
  ja: { you: 'あなた', them: 'コンピューター', roll: '振る', hold: '確定', pot: 'この番', one: '1が出て、この番の点は消えました。', yours: 'もう一度振りますか、確定しますか？', theirs: 'コンピューターが振っています。' },
  es: { you: 'Tú', them: 'Computadora', roll: 'Tirar', hold: 'Guardar', pot: 'Este turno', one: '¡Un uno! Se pierde el turno.', yours: '¿Tiras otra vez o guardas?', theirs: 'La computadora está tirando.' },
  pt: { you: 'Você', them: 'Computador', roll: 'Rolar', hold: 'Guardar', pot: 'Esta vez', one: 'Um! A vez foi perdida.', yours: 'Rola de novo ou guarda os pontos?', theirs: 'O computador está rolando.' },
};
const game = desk<State>({
  width: 360, height: 500, make, act, tick, css: style, words, levels: true, unit: 'streak',
  stats: () => [['goal', GOAL]],
  detail: (s, w) => `${w.you} ${s.points[0]} : ${s.points[1]} ${w.them}`,
  key: (_, key) => (key === ' ' || key === 'ArrowRight' ? 'roll' : key === 'Enter' || key === 'ArrowLeft' ? 'hold' : undefined),
  view: (s, w) => [
    box('sides', [0, 1].map((i) => box(`side${s.turn === i && !s.over ? ' on' : ''}`, [text('who', i ? w.them : w.you), text('points', s.points[i]), clock((s.points[i] + (s.turn === i ? s.pot : 0)) / GOAL)]))),
    text('note', s.lost ? w.one : s.turn ? w.theirs : w.yours),
    die(s.die, { c: `die huge${s.lost ? ' lost' : ''}` }),
    box('pot', [text('note', w.pot), text('big', s.pot)]),
    row(tap('hold', `${w.hold} ${s.turn ? '' : `+${s.pot}`}`, 'soft', { off: !!s.turn || !s.pot }), tap('roll', w.roll, 'go', { off: !!s.turn })),
  ],
});

export default game.default;
export const { css } = game;
