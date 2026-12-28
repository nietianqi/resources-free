import type { GameModule } from '@gp/game-sdk';

// The web build replaces this development registry with published entries only.
export const mains = import.meta.glob<GameModule>('./*/main.ts');
