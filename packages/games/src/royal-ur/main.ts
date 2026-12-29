import { duel } from '../boards/table.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const made = duel(game, style);
export const css = made.css;
export default made.default;
