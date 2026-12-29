import { patience } from '../cards/table.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const table = patience(game, style);
export const css = table.css;
export default table.default;
