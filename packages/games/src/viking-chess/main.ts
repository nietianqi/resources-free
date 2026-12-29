import { duel } from '../boards/table.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const made = duel(game, style, { sides: { en: ['Play the attackers', 'Play the king'], zh: ['执进攻方', '执国王'], ja: ['攻撃側', '王の側'], es: ['Juega con los atacantes', 'Juega con el rey'], pt: ['Jogar com os atacantes', 'Jogar com o rei'] } });
export const css = made.css;
export default made.default;
