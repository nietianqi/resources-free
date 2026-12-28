import { parseGameMessage, wrap, type AdKind, type HostToGame, type InitPayload } from './protocol.ts';

export interface HostHandlers {
  /** Called when the game asks for its initial state. */
  init(): Promise<InitPayload> | InitPayload;
  ready?(): void;
  error?(message: string): void;
  start?(): void;
  score?(mode: string, score: number): void;
  over?(mode: string, won: boolean): void;
  save?(data: unknown): void;
  muted?(muted: boolean): void;
  /** Resolves true when the ad was watched to the end. */
  ad?(kind: AdKind): Promise<boolean>;
}

/** Portal side of the bridge. Only trusts messages from this iframe and this origin. */
export class GameHost {
  private readonly origin: string;

  constructor(
    private readonly frame: HTMLIFrameElement,
    src: string,
    private readonly handlers: HostHandlers,
  ) {
    this.origin = new URL(src, location.href).origin;
    window.addEventListener('message', this.onMessage);
  }

  send(message: HostToGame): void {
    this.frame.contentWindow?.postMessage(wrap(message), this.origin);
  }

  destroy(): void {
    window.removeEventListener('message', this.onMessage);
  }

  private readonly onMessage = async (event: MessageEvent) => {
    if (event.source !== this.frame.contentWindow || event.origin !== this.origin) return;
    const message = parseGameMessage(event.data);
    if (!message) return;
    const h = this.handlers;
    switch (message.type) {
      case 'hello':
        this.send({ type: 'init', ...(await h.init()) });
        break;
      case 'ready':
        h.ready?.();
        break;
      case 'error':
        h.error?.(message.message);
        break;
      case 'start':
        h.start?.();
        break;
      case 'score':
        h.score?.(message.mode, message.score);
        break;
      case 'over':
        h.over?.(message.mode, message.won);
        break;
      case 'save':
        h.save?.(message.data);
        break;
      case 'muted':
        h.muted?.(message.muted);
        break;
      case 'ad': {
        let completed = false;
        try {
          completed = (await h.ad?.(message.kind)) ?? false;
        } finally {
          this.send({ type: 'ad-result', id: message.id, completed });
        }
      }
    }
  };
}
