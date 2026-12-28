interface ImportMetaEnv {
  readonly PUBLIC_CONTACT_EMAIL?: string;
  readonly PUBLIC_MAKER_NAME?: string;
  readonly PUBLIC_ADSENSE_CLIENT?: string;
  readonly PUBLIC_AD_SLOT_HOME?: string;
  readonly PUBLIC_AD_SLOT_LIST?: string;
  readonly PUBLIC_AD_SLOT_GAME_SIDE?: string;
  readonly PUBLIC_AD_SLOT_GAME_BELOW?: string;
  readonly PUBLIC_H5_GAMES_ADS?: string;
  readonly PUBLIC_CF_ANALYTICS_TOKEN?: string;
  readonly PUBLIC_EVENTS_ENDPOINT?: string;
}

interface Window {
  /** Set when Play was pressed before the player was ready. */
  playPressed?: boolean;
  adsbygoogle?: unknown[];
  adBreak?: (options: Record<string, unknown>) => void;
}
