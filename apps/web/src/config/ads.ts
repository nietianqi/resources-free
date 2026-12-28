/** Every ad position on the site. Pages only refer to these names. */
export const ads = {
  client: import.meta.env.PUBLIC_ADSENSE_CLIENT || '',
  h5: import.meta.env.PUBLIC_H5_GAMES_ADS === '1',
  slots: {
    home: { id: import.meta.env.PUBLIC_AD_SLOT_HOME || '', height: 120 },
    list: { id: import.meta.env.PUBLIC_AD_SLOT_LIST || '', height: 120 },
    gameSide: { id: import.meta.env.PUBLIC_AD_SLOT_GAME_SIDE || '', height: 280 },
    gameBelow: { id: import.meta.env.PUBLIC_AD_SLOT_GAME_BELOW || '', height: 120 },
  },
} as const;

export type AdSlotName = keyof typeof ads.slots;
