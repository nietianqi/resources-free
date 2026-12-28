/**
 * postMessage protocol between the portal page (host) and a game iframe.
 * Every message carries `ns` and `v`, so other widgets' messages are ignored.
 */
export const NS = 'gp';
export const VERSION = 1;
export const MAX_SAVE_BYTES = 256 * 1024;

export type AdKind = 'interstitial' | 'rewarded';

/** Best score per mode, e.g. { classic: 120 } or { easy: 95, hard: 410 }. */
export type Bests = Record<string, number>;

export interface InitPayload {
  locale: string;
  muted: boolean;
  bests: Bests;
  save: unknown;
}

export type GameToHost =
  | { type: 'hello' }
  | { type: 'ready' }
  | { type: 'error'; message: string }
  | { type: 'start' }
  | { type: 'score'; mode: string; score: number }
  | { type: 'over'; mode: string; won: boolean }
  | { type: 'save'; data: unknown }
  | { type: 'muted'; muted: boolean }
  | { type: 'ad'; id: number; kind: AdKind };

export type HostToGame =
  | ({ type: 'init' } & InitPayload)
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'mute'; muted: boolean }
  | { type: 'ad-result'; id: number; completed: boolean };

export type Envelope<T> = T & { ns: typeof NS; v: number };

export const wrap = <T extends object>(message: T): Envelope<T> => ({ ...message, ns: NS, v: VERSION });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isMode = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 32;

/** Returns null for foreign traffic and for malformed messages. */
export function parseGameMessage(data: unknown): GameToHost | null {
  if (!isRecord(data) || data.ns !== NS || data.v !== VERSION) return null;
  switch (data.type) {
    case 'hello':
    case 'ready':
    case 'start':
      return { type: data.type };
    case 'error':
      return { type: 'error', message: String(data.message ?? '').slice(0, 500) };
    case 'score':
      return isMode(data.mode) && typeof data.score === 'number' && Number.isFinite(data.score)
        ? { type: 'score', mode: data.mode, score: data.score }
        : null;
    case 'over':
      return isMode(data.mode) ? { type: 'over', mode: data.mode, won: data.won === true } : null;
    case 'save': {
      if (data.data === undefined) return null;
      try {
        const size = new TextEncoder().encode(JSON.stringify(data.data)).byteLength;
        return size <= MAX_SAVE_BYTES ? { type: 'save', data: data.data } : null;
      } catch {
        return null;
      }
    }
    case 'muted':
      return { type: 'muted', muted: data.muted === true };
    case 'ad':
      return typeof data.id === 'number' && (data.kind === 'interstitial' || data.kind === 'rewarded')
        ? { type: 'ad', id: data.id, kind: data.kind }
        : null;
    default:
      return null;
  }
}

export function parseHostMessage(data: unknown): HostToGame | null {
  if (!isRecord(data) || data.ns !== NS || data.v !== VERSION) return null;
  switch (data.type) {
    case 'init':
    case 'pause':
    case 'resume':
    case 'mute':
    case 'ad-result':
      return data as unknown as HostToGame;
    default:
      return null;
  }
}
