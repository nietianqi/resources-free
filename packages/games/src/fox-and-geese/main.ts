import { duel } from '../boards/table.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const made = duel(game, style, { sides: { en: ['Play the geese', 'Play the fox'], zh: ['执鹅', '执狐狸'], ja: ['ガチョウ側', 'キツネ側'], es: ['Juega con los gansos', 'Juega con el zorro'], pt: ['Jogar com os gansos', 'Jogar com a raposa'] } });
export const css = made.css;
export default made.default;
