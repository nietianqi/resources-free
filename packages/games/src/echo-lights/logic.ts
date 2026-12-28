import type { Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
export const PADS: Record<Level, number> = { easy: 4, medium: 6, hard: 9 };
/** The next pad never makes three in a row of the same, which would be hard to tell apart. */
export function extend(order: number[], pads: number, random: Random): number[] {
  const twice = order.length > 1 && order.at(-1) === order.at(-2);
  let next = Math.floor(random() * pads);
  while (twice && next === order.at(-1)) next = Math.floor(random() * pads);
  return [...order, next];
}
/** Milliseconds for one light. It gets shorter until the 16th round. */
export const pace = (round: number): number => Math.max(260, 620 - (round - 1) * 24);
