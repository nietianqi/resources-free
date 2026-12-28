/**
 * Every ad position on the site. Pages only refer to these names.
 * Shapes have a fixed size (global.css), so nothing moves when an ad arrives: a banner is 320×100 on phones and 728×90 on
 * wider screens, a box is always 300×250. Keep ads at least 150 px away from a game, as Google advises:
 * https://support.google.com/adsense/answer/2768340
 */
export const ads = {
  client: import.meta.env.PUBLIC_ADSENSE_CLIENT || '',
  h5: import.meta.env.PUBLIC_H5_GAMES_ADS === '1',
  slots: {
    home: { id: import.meta.env.PUBLIC_AD_SLOT_HOME || '', shape: 'banner' },
    list: { id: import.meta.env.PUBLIC_AD_SLOT_LIST || '', shape: 'banner' },
    gameSide: { id: import.meta.env.PUBLIC_AD_SLOT_GAME_SIDE || '', shape: 'box' },
    gameBelow: { id: import.meta.env.PUBLIC_AD_SLOT_GAME_BELOW || '', shape: 'box' },
  },
} as const;

export type AdSlotName = keyof typeof ads.slots;
