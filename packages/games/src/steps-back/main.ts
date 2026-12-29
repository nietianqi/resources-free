import { desk } from '../desk/desk.ts';
import { box, lives, tap, text } from '../desk/part.ts';
import { act, HEARTS, make, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { n1: 'Same field as just before?', n2: 'Same field as two steps ago?', n3: 'Same field as three steps ago?', same: 'Same field', watch: 'Remember the first fields.', missed: 'That was a match.' },
  zh: { n1: '和刚才的位置一样吗？', n2: '和两步之前的位置一样吗？', n3: '和三步之前的位置一样吗？', same: '位置相同', watch: '先记住前几个位置。', missed: '刚才那个是相同的。' },
  ja: { n1: '1つ前と同じ場所ですか？', n2: '2つ前と同じ場所ですか？', n3: '3つ前と同じ場所ですか？', same: '同じ場所', watch: '最初の場所を覚えましょう。', missed: '今のは同じ場所でした。' },
  es: { n1: '¿La misma casilla que recién?', n2: '¿La misma casilla que hace dos pasos?', n3: '¿La misma casilla que hace tres pasos?', same: 'Misma casilla', watch: 'Recuerda las primeras casillas.', missed: 'Esa sí coincidía.' },
  pt: { n1: 'A mesma casa de agora há pouco?', n2: 'A mesma casa de dois passos atrás?', n3: 'A mesma casa de três passos atrás?', same: 'Mesma casa', watch: 'Lembre-se das primeiras casas.', missed: 'Essa era igual.' },
};
const game = desk<State>({
  width: 360, height: 510, make, act, tick, css: style, words, timed: true, fast: true, levels: true,
  key: (_, key) => (key === ' ' || key === 'Enter' ? 'same' : undefined),
  view: (s, w) => [
    lives(s.hearts, HEARTS),
    text('note', s.missed ? w.missed : s.list.length <= s.back ? w.watch : w[`n${s.back}`]),
    box(`grid ${s.last}`, Array.from({ length: 9 }, (_, i) => box(`field${s.on && s.list.at(-1) === i ? ' lit' : ''}`))),
    tap('same', w.same, 'go', { off: s.over }),
  ],
});

export default game.default;
export const { css } = game;
