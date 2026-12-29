import { desk } from '../desk/desk.ts';
import { box, clock, die, row, tap, text } from '../desk/part.ts';
import { act, GOAL, make, tick, value, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { you: 'You', them: 'Computer', roll: 'Roll', more: 'Keep and roll on', bank: 'Bank', lost: 'Nothing counts. The points of this turn are gone.', pick: 'Tap the dice that count.', begin: 'Your turn. Roll six dice.', theirs: 'The computer is playing.', bad: 'One of these dice does not count.' },
  zh: { you: '你', them: '电脑', roll: '掷骰子', more: '留下再掷', bank: '存分', lost: '没有能计分的骰子，本轮得分清零。', pick: '点选能计分的骰子。', begin: '轮到你了，掷六个骰子。', theirs: '电脑正在掷。', bad: '选中的骰子里有一个不能计分。' },
  ja: { you: 'あなた', them: 'コンピューター', roll: '振る', more: '残して振る', bank: '貯める', lost: '点になる目がなく、この番の点は消えました。', pick: '点になるサイコロを選びます。', begin: 'あなたの番です。6つ振りましょう。', theirs: 'コンピューターの番です。', bad: '点にならないサイコロが入っています。' },
  es: { you: 'Tú', them: 'Computadora', roll: 'Tirar', more: 'Guardar y seguir', bank: 'Anotar', lost: 'Nada suma. Se pierden los puntos del turno.', pick: 'Toca los dados que suman.', begin: 'Tu turno. Tira seis dados.', theirs: 'Juega la computadora.', bad: 'Uno de esos dados no suma.' },
  pt: { you: 'Você', them: 'Computador', roll: 'Rolar', more: 'Guardar e seguir', bank: 'Anotar', lost: 'Nada pontua. Os pontos da vez se perdem.', pick: 'Toque nos dados que pontuam.', begin: 'Sua vez. Role seis dados.', theirs: 'O computador está jogando.', bad: 'Um desses dados não pontua.' },
};
const TABLE = [['1', '100'], ['5', '50'], ['1 1 1', '1000'], ['2 2 2', '200'], ['6 6 6', '600'], ['4×', '×2'], ['5×', '×4'], ['6×', '×8'], ['1–6', '1500'], ['2+2+2', '1500']];
const game = desk<State>({
  width: 360, height: 540, make, act, tick, css: style, words, levels: true, unit: 'streak',
  stats: () => [['goal', GOAL]],
  detail: (s, w) => `${w.you} ${s.points[0]} : ${s.points[1]} ${w.them}`,
  key: (_, key) => (/^[1-6]$/.test(key) ? `d${Number(key) - 1}` : key === ' ' ? 'roll' : key === 'Enter' ? 'bank' : undefined),
  view(s, w) {
    const fresh = !s.dice.length || s.lost;
    const now = value(s);
    return [
      box('sides', [0, 1].map((i) => box(`side${s.turn === i && !s.over ? ' on' : ''}`, [text('who', i ? w.them : w.you), text('points', s.points[i]), clock(s.points[i] / GOAL)]))),
      text('note', s.lost ? w.lost : s.turn ? w.theirs : fresh ? w.begin : s.pick.length && !now ? w.bad : w.pick),
      box('felt', s.dice.map((d, i) => die(d, { act: `d${i}`, c: `die${s.pick.includes(i) ? ' keep' : ''}${s.lost ? ' lost' : ''}`, off: !!s.turn || fresh }))),
      text('big', s.pot + now),
      row(tap('bank', `${w.bank} ${s.turn || !now ? '' : s.pot + now}`, 'soft', { off: !!s.turn || fresh || !now }), tap('roll', fresh ? w.roll : w.more, 'go', { off: !!s.turn || (!fresh && !now) })),
      box('table', TABLE.map(([a, b]) => box('entry', [text('a', a), text('b', b)]))),
    ];
  },
});

export default game.default;
export const { css } = game;
