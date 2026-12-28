import { shuffle, type Random } from '@gp/game-sdk';

export interface Field {
  width: number;
  height: number;
  mines: number;
  mine: boolean[];
  near: number[];
  open: boolean[];
  flag: boolean[];
  state: 'new' | 'playing' | 'won' | 'lost';
}

export function create(width: number, height: number, mines: number): Field {
  const n = width * height;
  return { width, height, mines, mine: Array(n).fill(false), near: Array(n).fill(0), open: Array(n).fill(false), flag: Array(n).fill(false), state: 'new' };
}

export function neighbours(field: Field, cell: number): number[] {
  const x = cell % field.width;
  const y = Math.floor(cell / field.width);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if ((dx || dy) && nx >= 0 && ny >= 0 && nx < field.width && ny < field.height) out.push(ny * field.width + nx);
    }
  return out;
}

/** Mines are laid on the first dig, never on that cell or next to it. */
function lay(field: Field, first: number, random: Random): void {
  const safe = new Set([first, ...neighbours(field, first)]);
  const cells = shuffle([...field.mine.keys()].filter((i) => !safe.has(i)), random);
  for (const i of cells.slice(0, field.mines)) field.mine[i] = true;
  field.near = field.mine.map((_, i) => neighbours(field, i).filter((j) => field.mine[j]).length);
  field.state = 'playing';
}

/** Opens a cell. On an open number with enough flags around it, opens its other neighbours. */
export function dig(field: Field, cell: number, random: Random): void {
  if (field.state === 'won' || field.state === 'lost' || field.flag[cell]) return;
  if (field.state === 'new') lay(field, cell, random);
  let stack = [cell];
  if (field.open[cell]) {
    const around = neighbours(field, cell);
    if (around.filter((i) => field.flag[i]).length !== field.near[cell]) return;
    stack = around;
  }
  while (stack.length) {
    const i = stack.pop()!;
    if (field.open[i] || field.flag[i]) continue;
    field.open[i] = true;
    if (field.mine[i]) {
      field.state = 'lost';
      return;
    }
    if (field.near[i] === 0) stack.push(...neighbours(field, i));
  }
  if (field.open.filter(Boolean).length === field.open.length - field.mines) field.state = 'won';
}

export function toggleFlag(field: Field, cell: number): void {
  if (field.state === 'won' || field.state === 'lost' || field.open[cell]) return;
  field.flag[cell] = !field.flag[cell];
}
