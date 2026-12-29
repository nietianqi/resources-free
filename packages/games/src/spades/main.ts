import { hands } from '../cards/hands.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const table = hands(game, style);
export const css = table.css;
export default table.default;
