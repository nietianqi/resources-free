import { duel } from '../boards/table.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const made = duel(game, style, { sides: { en: ['Play the goats', 'Play the tigers'], zh: ['执山羊', '执老虎'], ja: ['ヤギ側', 'トラ側'], es: ['Juega con las cabras', 'Juega con los tigres'], pt: ['Jogar com as cabras', 'Jogar com os tigres'] } });
export const css = made.css;
export default made.default;
