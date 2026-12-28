import { describe, expect, it } from 'vitest';
import { MAX_SAVE_BYTES, parseGameMessage, parseHostMessage, wrap } from './protocol.ts';
import { renderWav } from './sound.ts';
import { seeded, shuffle } from './dom.ts';

describe('protocol', () => {
  it('ignores foreign messages', () => {
    for (const data of [null, 'x', 1, {}, { type: 'ready' }, { ns: 'other', v: 1, type: 'ready' }, { ns: 'gp', v: 99, type: 'ready' }]) {
      expect(parseGameMessage(data)).toBeNull();
      expect(parseHostMessage(data)).toBeNull();
    }
  });
  it('rejects malformed scores', () => {
    expect(parseGameMessage(wrap({ type: 'score', mode: 'classic', score: NaN }))).toBeNull();
    expect(parseGameMessage(wrap({ type: 'score', mode: '', score: 1 }))).toBeNull();
    expect(parseGameMessage(wrap({ type: 'score', mode: 'classic', score: 7 }))).toEqual({ type: 'score', mode: 'classic', score: 7 });
  });
  it('caps save size and allows clearing', () => {
    expect(parseGameMessage(wrap({ type: 'save', data: 'x'.repeat(MAX_SAVE_BYTES) }))).toBeNull();
    expect(parseGameMessage(wrap({ type: 'save', data: '界'.repeat(MAX_SAVE_BYTES / 2) }))).toBeNull();
    expect(parseGameMessage(wrap({ type: 'save', data: null }))).toEqual({ type: 'save', data: null });
  });
});

it('renders a valid WAV header', () => {
  const wav = renderWav({ notes: [440, 880], length: 0.1, wave: 'sine', volume: 1 });
  expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
  expect(new DataView(wav.buffer).getUint32(40, true)).toBe(wav.length - 44);
});

it('shuffles deterministically without losing items', () => {
  const items = [1, 2, 3, 4, 5, 6];
  expect(shuffle(items, seeded(1))).toEqual(shuffle(items, seeded(1)));
  expect(shuffle(items, seeded(1)).sort()).toEqual(items);
});
