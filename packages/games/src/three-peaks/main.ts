import { patience } from '../cards/table.ts';
import { DEALS } from './deals.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const table = patience(game, style, DEALS);
export const css = table.css;
export default table.default;
