import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Game } from '@gp/games/schema';

/** Build-time only. Screenshots sit next to the game as shot-1.webp and shot-2.webp. */
export const SHOT = { width: 960, height: 600 };
const file = (slug: string, n: number) => resolve(process.cwd(), '../../packages/games/src', slug, `shot-${n}.webp`);

export const shotsOf = (game: Game): number[] => [1, 2].filter((n) => existsSync(file(game.slug, n)));
export const shotHref = (slug: string, n: number): string => `/shots/${slug}-${n}.webp`;
export const readShot = (slug: string, n: number): Buffer => readFileSync(file(slug, n));
