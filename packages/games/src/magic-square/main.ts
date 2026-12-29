import { desk } from '../desk/desk.ts';
import { box, tap, text, type Part } from '../desk/part.ts';
import { act, free, full, lines, make, sum, total, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { say: 'Every row, column and diagonal adds up to' },
  zh: { say: '每行、每列和两条对角线之和都是' },
  ja: { say: '縦、横、斜めの合計がすべて同じ：' },
  es: { say: 'Cada fila, columna y diagonal suma' },
  pt: { say: 'Cada linha, coluna e diagonal soma' },
};
const game = desk<State>({
  width: 370, height: 540, make, act, css: style, words, levels: true, unit: 'time',
  view(s, w) {
    const n = s.size;
    const all = lines(n);
    const tell = (k: number): Part => text(`total${full(s, all[k]) ? (total(s, all[k]) === sum(n) ? ' fine' : ' wrong') : ''}`, total(s, all[k]));
    const cells: Part[] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const i = r * n + c;
        cells.push(s.given[i] ? text('num', s.at[i]!) : tap(`c${i}`, s.at[i] ?? '', 'num open', { label: String(s.at[i] ?? '?') }));
      }
      cells.push(tell(r));
    }
    for (let c = 0; c < n; c++) cells.push(tell(n + c));
    cells.push(tell(2 * n));
    return [
      text('note', `${w.say} ${sum(n)}`),
      box('top', [tell(2 * n + 1)]),
      box(`grid s${n}`, cells),
      box('tray', free(s).map((v) => tap(`t${v}`, v, `tile${s.pick === v ? ' held' : ''}`))),
    ];
  },
});

export default game.default;
export const { css } = game;
