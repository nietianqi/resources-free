import { desk } from '../desk/desk.ts';
import { box, lives, tap, text } from '../desk/part.ts';
import { act, HEARTS, make, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { show: 'Remember the bright tiles.', play: 'Tap them all.', left: 'left', done: 'All found!', lost: 'Three wrong. Here they were.' },
  zh: { show: '记住亮起的方块。', play: '把它们都点出来。', left: '还剩', done: '全部找到！', lost: '错了三次，正确位置在这里。' },
  ja: { show: '光るタイルを覚えましょう。', play: '全部タップしましょう。', left: '残り', done: '全部見つけました！', lost: '3回まちがい。正解はここです。' },
  es: { show: 'Recuerda las casillas brillantes.', play: 'Tócalas todas.', left: 'faltan', done: '¡Todas!', lost: 'Tres errores. Estaban aquí.' },
  pt: { show: 'Memorize as casas acesas.', play: 'Toque em todas.', left: 'faltam', done: 'Todas!', lost: 'Três erros. Elas estavam aqui.' },
};
const game = desk<State>({
  width: 360, height: 470, make, act, tick, css: style, words, timed: true, fast: true,
  stats: (s) => [['level', s.stage]],
  view: (s, w) => {
    const won = s.found.length === s.lit.length;
    return [
      lives(s.hearts, HEARTS),
      text('note', s.phase === 'show' ? `${w.show} (${s.lit.length})` : s.phase === 'play' ? `${w.play} (${w.left} ${s.lit.length - s.found.length})` : won ? w.done : w.lost),
      box('grid', Array.from({ length: s.size * s.size }, (_, i) => {
        const lit = s.lit.includes(i);
        const look = s.phase === 'show' ? (lit ? ' lit' : '') : s.found.includes(i) ? ' lit' : s.missed.includes(i) ? ' wrong' : s.phase === 'done' && lit ? ' late' : '';
        return tap(`t${i}`, '', `cell${look}`, { off: s.phase !== 'play', label: `${Math.floor(i / s.size) + 1}, ${(i % s.size) + 1}` });
      }), { style: `grid-template-columns:repeat(${s.size},1fr)` }),
    ];
  },
});

export default game.default;
export const { css } = game;
