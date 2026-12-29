import { desk } from '../desk/desk.ts';
import { box, clock, lives, tap, text } from '../desk/part.ts';
import { act, HEARTS, make, SECONDS, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { ask: 'Which number comes next?', next: 'Next row', add: 'Always {a}.', times: 'Always times {a}.', grow: 'The step starts at {a} and grows by 1.', pair: 'In turn +{a} and −{b}.', sum: 'Each number is the sum of the two before it.', square: 'Square numbers from {a}², plus {b}.', swing: 'Two rows in turn: +{a} and −{b}.', double: 'Always times 2, then plus {b}.' },
  zh: { ask: '下一个数是多少？', next: '下一题', add: '每次 {a}。', times: '每次乘以 {a}。', grow: '差从 {a} 开始，每次多 1。', pair: '轮流 +{a} 和 −{b}。', sum: '每个数是前两个数之和。', square: '从 {a}² 开始的平方数，再加 {b}。', swing: '两列数交替：+{a} 和 −{b}。', double: '每次乘以 2 再加 {b}。' },
  ja: { ask: '次の数はどれですか？', next: '次の問題', add: '毎回 {a} です。', times: '毎回 {a} 倍です。', grow: '差は {a} から1ずつ増えます。', pair: '+{a} と −{b} を交互にくり返します。', sum: '前の2つを足した数です。', square: '{a}² から始まる平方数に {b} を足します。', swing: '2つの列が交互：+{a} と −{b}。', double: '2倍して {b} を足します。' },
  es: { ask: '¿Qué número sigue?', next: 'Otra serie', add: 'Siempre {a}.', times: 'Siempre por {a}.', grow: 'El paso empieza en {a} y crece de 1 en 1.', pair: 'Se alternan +{a} y −{b}.', sum: 'Cada número es la suma de los dos anteriores.', square: 'Cuadrados desde {a}², más {b}.', swing: 'Dos series alternadas: +{a} y −{b}.', double: 'Siempre por 2 y luego más {b}.' },
  pt: { ask: 'Qual número vem depois?', next: 'Outra série', add: 'Sempre {a}.', times: 'Sempre vezes {a}.', grow: 'O passo começa em {a} e cresce de 1 em 1.', pair: 'Alternam-se +{a} e −{b}.', sum: 'Cada número é a soma dos dois anteriores.', square: 'Quadrados a partir de {a}², mais {b}.', swing: 'Duas séries alternadas: +{a} e −{b}.', double: 'Sempre vezes 2 e depois mais {b}.' },
};
const game = desk<State>({
  width: 370, height: 470, make, act, tick, css: style, words, timed: true,
  stats: (s) => [['level', s.stage]],
  key: (s, key) => (s.seen ? (key === 'Enter' || key === ' ' ? 'next' : undefined) : /^[1-4]$/.test(key) ? `a${Number(key) - 1}` : undefined),
  view(s, w) {
    const [a, b] = s.how;
    const sign = s.rule === 'add' ? (a > 0 ? `+${a}` : `−${-a}`) : String(a);
    return [
      lives(s.hearts, HEARTS),
      clock(s.left / SECONDS),
      text('note', w.ask),
      box('line', [...s.list.map((n) => text('num', n)), text(`num ask${s.seen ? ' open' : ''}`, s.seen ? s.answer : '?')]),
      box('four', s.four.map((n, i) => tap(`a${i}`, n, `choice${s.seen && n === s.answer ? ' good' : s.picked === i ? ' bad' : ''}`, { off: s.seen }))),
      text('how', s.seen ? w[s.rule].replace('{a}', sign).replace('{b}', String(b)) : ''),
      tap('next', w.next, `go${s.seen ? '' : ' hidden'}`, { off: !s.seen || s.over }),
    ];
  },
});

export default game.default;
export const { css } = game;
