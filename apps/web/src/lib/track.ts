import { site } from '../config/site.ts';

export type TrackEvent = 'game_open' | 'game_ready' | 'game_start' | 'game_over' | 'game_error' | 'favorite' | 'share' | 'goal_done';

/** Sends an anonymous event. Does nothing until PUBLIC_EVENTS_ENDPOINT is set. */
export function track(event: TrackEvent, slug: string, extra: Record<string, string | boolean> = {}): void {
  if (!site.eventsEndpoint) return;
  try {
    navigator.sendBeacon?.(site.eventsEndpoint, JSON.stringify({ event, slug, lang: document.documentElement.lang, ...extra }));
  } catch {
    // Blocked or misconfigured analytics must never stop gameplay.
  }
}
