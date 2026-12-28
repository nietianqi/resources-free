import { Howl, Howler } from 'howler';

type Wave = 'sine' | 'square' | 'triangle' | 'noise';
interface Tone {
  /** Frequencies in Hz, played one after another. */
  notes: number[];
  /** Seconds per note. */
  length: number;
  wave: Wave;
  volume: number;
}

/** Every effect is synthesised here, so there are no audio files to license or download. */
const TONES = {
  tap: { notes: [420], length: 0.045, wave: 'triangle', volume: 0.35 },
  move: { notes: [260], length: 0.05, wave: 'sine', volume: 0.35 },
  score: { notes: [560, 760], length: 0.06, wave: 'triangle', volume: 0.4 },
  bonus: { notes: [520, 660, 880], length: 0.07, wave: 'triangle', volume: 0.4 },
  bad: { notes: [190, 150], length: 0.09, wave: 'square', volume: 0.16 },
  hit: { notes: [120], length: 0.09, wave: 'noise', volume: 0.3 },
  win: { notes: [523, 659, 784, 1047], length: 0.12, wave: 'triangle', volume: 0.45 },
  lose: { notes: [330, 262, 196], length: 0.16, wave: 'triangle', volume: 0.4 },
  // Nine notes that sound well in any order, for games that play melodies.
  pad1: { notes: [262], length: 0.3, wave: 'triangle', volume: 0.45 },
  pad2: { notes: [294], length: 0.3, wave: 'triangle', volume: 0.45 },
  pad3: { notes: [330], length: 0.3, wave: 'triangle', volume: 0.45 },
  pad4: { notes: [392], length: 0.3, wave: 'triangle', volume: 0.45 },
  pad5: { notes: [440], length: 0.3, wave: 'triangle', volume: 0.45 },
  pad6: { notes: [523], length: 0.3, wave: 'triangle', volume: 0.45 },
  pad7: { notes: [587], length: 0.3, wave: 'triangle', volume: 0.45 },
  pad8: { notes: [659], length: 0.3, wave: 'triangle', volume: 0.45 },
  pad9: { notes: [784], length: 0.3, wave: 'triangle', volume: 0.45 },
} satisfies Record<string, Tone>;

export type SoundName = keyof typeof TONES;
const RATE = 22050;

export function renderWav({ notes, length, wave }: Tone): Uint8Array {
  const perNote = Math.floor(RATE * length);
  const samples = perNote * notes.length;
  const bytes = new Uint8Array(44 + samples * 2);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i++) bytes[at + i] = value.charCodeAt(i);
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const t = (i % perNote) / RATE;
    const phase = (t * notes[Math.floor(i / perNote)]) % 1;
    const raw =
      wave === 'sine' ? Math.sin(phase * Math.PI * 2)
      : wave === 'square' ? (phase < 0.5 ? 1 : -1)
      : wave === 'triangle' ? 1 - 4 * Math.abs(phase - 0.5)
      : Math.random() * 2 - 1;
    // Short attack and full decay on each note, which avoids clicks.
    const envelope = Math.min(1, t / 0.004) * (1 - t / length);
    view.setInt16(44 + i * 2, raw * envelope * 32767, true);
  }
  return bytes;
}

const cache = new Map<SoundName, Howl>();

export function playSound(name: SoundName): void {
  let howl = cache.get(name);
  if (!howl) {
    const tone: Tone = TONES[name];
    const src = `data:audio/wav;base64,${btoa(String.fromCharCode(...renderWav(tone)))}`;
    howl = new Howl({ src: [src], format: ['wav'], volume: tone.volume });
    cache.set(name, howl);
  }
  howl.play();
}

export const muteAll = (muted: boolean): void => void Howler.mute(muted);
