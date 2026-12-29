import { desk } from '../desk/desk.ts';
import { box, tap, text, type Part } from '../desk/part.ts';
import { act, line, make, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { pick: 'Choose a number below.', put: 'Tap a free field.' },
  zh: { pick: '先在下面选一个数。', put: '再点一个空格。' },
  ja: { pick: '下から数を選びます。', put: 'あいているマスをタップします。' },
  es: { pick: 'Elige un número de abajo.', put: 'Toca una casilla libre.' },
  pt: { pick: 'Escolha um número abaixo.', put: 'Toque em uma casa livre.' },
};
const game = desk<State>({
  width: 370, height: 540, make, act, css: style, words, levels: true, unit: 'time',
  view(s, w) {
    const wide = s.size * 2 - 1;
    const cells: Part[] = [];
    for (let y = 0; y < wide; y++) for (let x = 0; x < wide; x++) {
      const [a, b] = [Math.floor(x / 2), Math.floor(y / 2)];
      if (x % 2 && y % 2) cells.push(box('hole'));
      else if (x % 2) cells.push(text('sign', a === s.size - 2 ? '=' : s.across[a]));
      else if (y % 2) cells.push(text('sign', b === s.size - 2 ? '=' : s.down[b]));
      else {
        const i = b * s.size + a;
        const [r, c] = [line(s, b, false), line(s, a, true)];
        const look = r === false || c === false ? ' wrong' : r && c ? ' fine' : '';
        cells.push(s.given[i] ? text('num', s.at[i]!) : tap(`c${i}`, s.at[i] ?? '', `num open${look}`, { label: String(s.at[i] ?? '?') }));
      }
    }
    return [
      box(`grid s${s.size}`, cells),
      text('note', s.over ? '' : s.pick < 0 ? w.pick : w.put),
      box('tray', s.tray.map((n, i) => tap(`t${i}`, n, `tile${s.pick === i ? ' held' : ''}`))),
    ];
  },
});

export default game.default;
export const { css } = game;
