import {
  parseHostMessage,
  wrap,
  type AdKind,
  type Bests,
  type GameToHost,
  type HostToGame,
  type InitPayload,
} from './protocol.ts';

export type ScoreOrder = 'high' | 'low';
type Listener = () => void;

const parentOrigin = (): string => {
  const ancestor = window.location.ancestorOrigins?.[0];
  if (ancestor && ancestor !== 'null') return ancestor;
  try {
    return new URL(document.referrer).origin;
  } catch {
    return '*';
  }
};

/** Game side of the bridge. Falls back to localStorage when opened outside the portal. */
export class GameClient {
  locale = 'en';
  muted = false;
  save: unknown = null;
  bests: Bests = {};
  /** Mode asked for in the page address, for example "daily". */
  readonly mode = new URLSearchParams(location.search).get('mode');

  private readonly embedded = window.parent !== window;
  private readonly target = parentOrigin();
  private readonly listeners = { pause: new Set<Listener>(), resume: new Set<Listener>(), mute: new Set<Listener>() };
  private readonly ads = new Map<number, (completed: boolean) => void>();
  private adId = 0;
  private onInit?: (payload: InitPayload) => void;

  constructor(
    readonly slug: string,
    readonly scoreOrder: ScoreOrder = 'high',
  ) {
    if (this.embedded) window.addEventListener('message', this.onMessage);
    document.addEventListener('visibilitychange', () => this.emit(document.hidden ? 'pause' : 'resume'));
  }

  async connect(timeoutMs = 3000): Promise<void> {
    const params = new URLSearchParams(location.search);
    let payload: InitPayload = {
      locale: params.get('lang') ?? navigator.language,
      muted: false,
      bests: {},
      save: null,
    };
    if (this.embedded) {
      const received = await new Promise<InitPayload | null>((resolve) => {
        const timer = setTimeout(() => resolve(null), timeoutMs);
        this.onInit = (value) => {
          clearTimeout(timer);
          resolve(value);
        };
        this.post({ type: 'hello' });
      });
      if (received) payload = received;
    } else {
      try {
        payload = { ...payload, ...JSON.parse(localStorage.getItem(this.storageKey) ?? '{}') };
      } catch {
        /* storage blocked or corrupted: play without a save */
      }
    }
    this.locale = payload.locale;
    this.muted = payload.muted;
    this.bests = { ...payload.bests };
    this.save = payload.save ?? null;
  }

  ready(): void {
    this.post({ type: 'ready' });
  }

  fail(message: string): void {
    this.post({ type: 'error', message });
  }

  start(): void {
    this.post({ type: 'start' });
  }

  /** Records a score. Returns true when it beats the previous best for this mode. */
  submitScore(score: number, mode = 'classic'): boolean {
    this.post({ type: 'score', mode, score });
    const best = this.bests[mode];
    const isBest = best === undefined || (this.scoreOrder === 'high' ? score > best : score < best);
    if (isBest) {
      this.bests[mode] = score;
      this.persistStandalone();
    }
    return isBest;
  }

  over(won: boolean, mode = 'classic'): void {
    this.post({ type: 'over', mode, won });
  }

  /** Stores JSON-serialisable progress. Pass null to clear it. */
  store(data: unknown): void {
    this.save = data;
    this.post({ type: 'save', data });
    this.persistStandalone();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.post({ type: 'muted', muted });
    this.emit('mute');
  }

  /** Asks the portal for an ad. Resolves false straight away when none is available. */
  requestAd(kind: AdKind): Promise<boolean> {
    if (!this.embedded) return Promise.resolve(false);
    const id = ++this.adId;
    return new Promise((resolve) => {
      // Bound the wait even if an embedding host has no ad handler.
      const timer = setTimeout(() => {
        this.ads.delete(id);
        resolve(false);
      }, 130_000);
      this.ads.set(id, (completed) => {
        clearTimeout(timer);
        resolve(completed);
      });
      this.post({ type: 'ad', id, kind });
    });
  }

  on(event: 'pause' | 'resume' | 'mute', listener: Listener): () => void {
    this.listeners[event].add(listener);
    return () => this.listeners[event].delete(listener);
  }

  private get storageKey() {
    return `gp:${this.slug}`;
  }

  private emit(event: 'pause' | 'resume' | 'mute') {
    this.listeners[event].forEach((listener) => listener());
  }

  private post(message: GameToHost) {
    if (this.embedded) window.parent.postMessage(wrap(message), this.target);
  }

  private persistStandalone() {
    if (this.embedded) return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({ bests: this.bests, save: this.save }));
    } catch {
      /* private mode or quota exceeded */
    }
  }

  private readonly onMessage = (event: MessageEvent) => {
    if (event.source !== window.parent) return;
    const message: HostToGame | null = parseHostMessage(event.data);
    if (!message) return;
    switch (message.type) {
      case 'init':
        this.onInit?.(message);
        break;
      case 'pause':
      case 'resume':
        this.emit(message.type);
        break;
      case 'mute':
        this.muted = message.muted;
        this.emit('mute');
        break;
      case 'ad-result':
        this.ads.get(message.id)?.(message.completed);
        this.ads.delete(message.id);
    }
  };
}
