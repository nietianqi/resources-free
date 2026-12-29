import { duel } from '../boards/table.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const made = duel(game, style, { sides: { en: ['Order: five in a row', 'Chaos: prevent it'], zh: ['秩序：连成五个', '混沌：阻止连线'], ja: ['秩序：5つ並べる', '混沌：じゃまする'], es: ['Orden: cinco en línea', 'Caos: evitarlo'], pt: ['Ordem: cinco em linha', 'Caos: impedir'] } });
export const css = made.css;
export default made.default;
