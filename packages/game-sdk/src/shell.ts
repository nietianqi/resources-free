import type { GameClient } from './client.ts';
import { h } from './dom.ts';
import { muteAll, playSound, type SoundName } from './sound.ts';
import { translator, type StringKey, type Translate } from './strings.ts';
import './shell.css';

export interface OverlayAction {
  label: StringKey;
  run(): void;
}

export interface OverlayOptions {
  title: string;
  detail?: string;
  actions: OverlayAction[];
}

/** Frame shared by every game: stats, mode picker, restart, sound and the start/end overlay. */
export class Shell {
  readonly t: Translate;
  /** The area a game draws in. It is a size container, so boards can use cqmin units. */
  readonly stage = h('div', { class: 'gp-stage' });
  readonly tools = h('div', { class: 'gp-tools' });

  private readonly stats = h('dl', { class: 'gp-stats' });
  private readonly controls = h('div', { class: 'gp-controls' });
  private readonly values = new Map<string, HTMLElement>();
  private readonly live = h('p', { class: 'gp-sr', 'aria-live': 'polite' });
  private overlay: HTMLElement | null = null;

  constructor(
    readonly client: GameClient,
    root: HTMLElement,
    /** Game title in the player's language. */
    readonly title: string,
  ) {
    this.t = translator(client.locale);
    const sound = h('button', { class: 'gp-icon', type: 'button' });
    const paint = () => {
      muteAll(client.muted);
      const label = this.t(client.muted ? 'unmute' : 'mute');
      sound.title = label;
      sound.setAttribute('aria-label', label);
      sound.innerHTML = client.muted ? ICONS.muted : ICONS.sound;
    };
    sound.addEventListener('click', () => client.setMuted(!client.muted));
    client.on('mute', paint);
    paint();
    this.controls.append(sound);
    root.append(h('header', { class: 'gp-bar' }, this.stats, this.controls), this.stage, this.tools, this.live);
  }

  /** Adds or updates one value in the top bar. */
  stat(key: StringKey, value: string | number): void;
  /** Values that only one game has bring their own label. */
  stat(key: string, value: string | number, label: string): void;
  stat(key: string, value: string | number, label?: string): void {
    let node = this.values.get(key);
    if (!node) {
      node = h('dd');
      this.values.set(key, node);
      this.stats.append(h('div', {}, h('dt', {}, label ?? this.t(key as StringKey)), node));
    }
    node.textContent = String(value);
  }

  button(label: StringKey, icon: keyof typeof ICONS, run: () => void): HTMLButtonElement {
    const node = h('button', { class: 'gp-icon', type: 'button', title: this.t(label), 'aria-label': this.t(label) });
    node.innerHTML = ICONS[icon];
    node.addEventListener('click', run);
    this.controls.prepend(node);
    return node;
  }

  select(label: StringKey, options: { value: string; text: string }[], value: string, change: (value: string) => void) {
    const node = h('select', { class: 'gp-select', 'aria-label': this.t(label) },
      ...options.map((o) => h('option', { value: o.value, selected: o.value === value }, o.text)));
    node.addEventListener('change', () => {
      node.blur();
      change(node.value);
    });
    this.controls.prepend(node);
    return node;
  }

  show({ title, detail, actions }: OverlayOptions): void {
    this.hide();
    const buttons = actions.map((action, i) =>
      h('button', {
        type: 'button',
        class: i === 0 ? 'gp-cta' : 'gp-cta gp-cta-quiet',
        onclick: () => {
          this.hide();
          action.run();
        },
      }, this.t(action.label)));
    this.overlay = h('div', { class: 'gp-overlay' },
      h('div', { class: 'gp-panel' }, h('h2', {}, title), ...(detail ? [h('p', {}, detail)] : []), ...buttons));
    this.stage.append(this.overlay);
    this.say(detail ? `${title}. ${detail}` : title);
    buttons[0]?.focus({ preventScroll: true });
  }

  hide(): void {
    this.overlay?.remove();
    this.overlay = null;
  }

  get blocked(): boolean {
    return this.overlay !== null;
  }

  say(text: string): void {
    this.live.textContent = text;
  }

  sound(name: SoundName): void {
    if (!this.client.muted) playSound(name);
  }
}

const svg = (path: string) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

export const ICONS = {
  restart: svg('<path d="M4 4v6h6"/><path d="M4.5 10A8 8 0 1 1 4 13"/>'),
  undo: svg('<path d="M9 5 4 10l5 5"/><path d="M4 10h10a5 5 0 0 1 0 10h-3"/>'),
  pause: svg('<path d="M8 5v14M16 5v14"/>'),
  sound: svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/>'),
  muted: svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 10 4 4m0-4-4 4"/>'),
};
