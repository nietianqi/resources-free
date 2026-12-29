import { duel } from '../boards/table.ts';
import { game } from './logic.ts';
import style from './style.css?inline';

const made = duel(game, style, { names: { up: { en: 'Promote', zh: '升变', ja: '成る', es: 'Promover', pt: 'Promover' }, stay: { en: 'Do not promote', zh: '不升变', ja: '成らない', es: 'No promover', pt: 'Não promover' } } });
export const css = made.css;
export default made.default;
