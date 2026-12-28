import { GameClient, type ScoreOrder } from './client.ts';
import { h } from './dom.ts';
import { Shell } from './shell.ts';

export * from './client.ts';
export * from './daily.ts';
export * from './dom.ts';
export * from './shell.ts';
export type { SoundName } from './sound.ts';
export { localized } from './strings.ts';
export type { StringKey, Translate } from './strings.ts';

export type GameMain = (shell: Shell) => void | Promise<void>;

/**
 * What a game's main.ts exports. Styles are passed as text (import css from './style.css?inline').
 * A plain CSS import would be bundled into every game's page.
 */
export interface GameModule {
  default: GameMain;
  css?: string;
}

/** Connects to the portal, builds the shell, runs the game and reports readiness or failure. */
export async function boot(slug: string, scoreOrder: ScoreOrder, root: HTMLElement, titles: Record<string, string>, load: () => Promise<GameModule>) {
  const client = new GameClient(slug, scoreOrder);
  try {
    const [game] = await Promise.all([load(), client.connect()]);
    document.documentElement.lang = client.locale;
    if (game.css) document.head.append(h('style', {}, game.css));
    await game.default(new Shell(client, root, titles[client.locale] ?? titles.en ?? slug));
    client.ready();
  } catch (error) {
    client.fail(error instanceof Error ? error.message : String(error));
    throw error;
  }
}
