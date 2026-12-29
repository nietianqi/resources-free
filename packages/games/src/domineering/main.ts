import { duel } from '../boards/table.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const made = duel(game, style, { sides: { en: ['Upright, you start', 'Lying, computer starts'], zh: ['竖放，你先走', '横放，电脑先走'], ja: ['縦置き・先手', '横置き・後手'], es: ['Verticales, empiezas tú', 'Horizontales, empieza la computadora'], pt: ['Verticais, você começa', 'Horizontais, o computador começa'] } });
export const css = made.css;
export default made.default;
