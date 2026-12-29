import { duel } from '../boards/table.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const made = duel(game, style, { sides: { en: ['Play the hounds', 'Play the hare'], zh: ['执猎犬', '执野兔'], ja: ['猟犬側', 'ウサギ側'], es: ['Juega con los perros', 'Juega con la liebre'], pt: ['Jogar com os cães', 'Jogar com a lebre'] } });
export const css = made.css;
export default made.default;
