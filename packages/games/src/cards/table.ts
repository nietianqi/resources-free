import { formatTime, h, localized, seeded, type GameMain, type GameModule } from '@gp/game-sdk';
import { copy, isRed, isStuck, nameOf, presses, rank, RANKS, recolor, steps, suit, SUITS, turnOver, type Patience, type State } from './deck.ts';
import base from './table.css?inline';

const WORDS = {
  en: { stuck: 'No move left', detail: 'Take back a few moves or deal again.', collect: 'Collect', cards: 'Cards' },
  zh: { stuck: '没有可走的牌了', detail: '撤销几步，或者重新发牌。', collect: '收牌', cards: '牌数' },
  ja: { stuck: '動かせるカードがありません', detail: '何手か戻すか、配り直しましょう。', collect: 'まとめる', cards: 'カード' },
  es: { stuck: 'No quedan jugadas', detail: 'Deshaz algunas jugadas o reparte de nuevo.', collect: 'Recoger', cards: 'Cartas' },
  pt: { stuck: 'Não há mais jogadas', detail: 'Desfaça algumas jogadas ou dê as cartas de novo.', collect: 'Recolher', cards: 'Cartas' },
};
const TALL = 1.36;
interface Save { v: 1; state: State; seconds: number; moves: number }

/** `deals` are seeds of deals that can be won. Table, dragging, tapping, undo, hints and saving for patience games. */
export function patience(game: Patience, css: string, deals?: number[]): Required<GameModule> {
  const main: GameMain = (shell) => {
    const { t, client } = shell;
    const words = localized(client.locale, WORDS);
    const saved = client.save as Save | null;
    const fresh = () => {
      const state = deals ? recolor(game.deal(seeded(deals[Math.floor(Math.random() * deals.length)])), Math.random) : game.deal(Math.random);
      game.settle?.(state);
      return state;
    };
    const total = (s: State) => s.piles.reduce((n, p) => n + p.cards.length, 0);
    const kept = saved?.v === 1 && Array.isArray(saved.state?.piles) && total(saved.state) === total(fresh()) && saved.state.piles.every((p) => Array.isArray(p.cards) && Number.isInteger(p.down));
    let state = kept ? saved!.state : fresh();
    let seconds = kept ? Number(saved!.seconds) || 0 : 0;
    let moves = kept ? Number(saved!.moves) || 0 : 0;
    let past: string[] = [];
    let held: { from: number; index: number } | null = null;
    let over = false;
    let round = 0;
    let unit = 0;
    let tall = false;
    let size: { width: number; height: number } = game;

    const nodes = new Map<number, HTMLButtonElement>();
    const board = h('div', { class: 'patience' });
    shell.stage.append(board);
    let slots: HTMLElement[] = [];
    const where = (card: number) => {
      const from = state.piles.findIndex((p) => p.cards.includes(card));
      return { from, index: state.piles[from]?.cards.indexOf(card) ?? -1 };
    };
    const makeCards = () => {
      nodes.clear();
      const all = state.piles.flatMap((p) => p.cards);
      for (const card of all) nodes.set(card, h('button', { type: 'button', class: isRed(card) ? 'card red' : 'card', 'data-card': card, 'aria-label': nameOf(card), onclick: () => tapCard(card) },
        h('b', {}, RANKS[rank(card)]), h('i', {}, SUITS[suit(card)]), h('span', {}, SUITS[suit(card)])));
      slots = game.spots(state, tall).map((spot, at) => h('button', { type: 'button', class: `slot ${spot.kind}`, 'aria-label': spot.label ?? spot.kind, tabindex: spot.kind === 'stock' ? 0 : -1, onclick: () => tapPile(at, -1) }));
      board.replaceChildren(...slots, ...nodes.values());
    };
    const showTime = () => {
      if (!game.points) shell.stat('time', formatTime(seconds));
      const best = client.bests.classic;
      shell.stat('best', best === undefined ? '–' : game.points ? best : formatTime(best));
    };
    const render = () => {
      const spots = game.spots(state, tall);
      let layer = 1;
      spots.forEach((spot, at) => {
        const slot = slots[at];
        const p = state.piles[at];
        slot.style.transform = `translate(${spot.x * unit}px, ${spot.y * unit * TALL}px)`;
        slot.textContent = p.cards.length ? '' : (spot.label ?? '');
        slot.hidden = spot.kind === 'gone';
        const n = p.cards.length;
        const wide = spot.fan === 'right';
        // Covered cards need less room than open ones.
        const full = wide ? 0.42 : 0.3 * TALL;
        const need = (n - 1 - Math.min(p.down, n - 1)) * full + Math.min(p.down, Math.max(0, n - 1)) * full * 0.5;
        const room = (spot.room ?? (wide ? size.width - spot.x - 1 : size.height - spot.y - 1)) * (wide ? 1 : TALL);
        const squeeze = need > room ? room / need : 1;
        let shift = 0;
        p.cards.forEach((card, index) => {
          const node = nodes.get(card)!;
          const down = index < p.down;
          node.style.transform = `translate(${(spot.x + (wide ? shift : 0)) * unit}px, ${(spot.y * TALL + (spot.fan === 'down' ? shift : 0)) * unit}px)`;
          node.style.zIndex = String(layer++);
          node.classList.toggle('down', down);
          node.classList.toggle('picked', held?.from === at && index >= held.index);
          node.hidden = spot.kind === 'gone' || (!spot.fan && index < n - 3);
          node.setAttribute('aria-label', down ? '?' : nameOf(card));
          node.dataset.count = spot.count && index === n - 1 ? String(n) : '';
          if (spot.fan) shift += full * squeeze * (down ? 0.5 : 1);
        });
      });
      undo.disabled = !past.length || over;
      const [done, all] = game.progress(state);
      if (game.points) shell.stat('score', game.points(state));
      shell.stat('cards', `${done}/${all}`, words.cards);
      if (!game.points) shell.stat('moves', moves);
      showTime();
    };
    const persist = () => client.store(over ? null : { v: 1, state, seconds, moves });
    const end = (won: boolean) => {
      over = true;
      held = null;
      const result = game.points ? game.points(state) : seconds;
      const isBest = (won || !!game.points) && client.submitScore(result);
      client.over(won);
      persist();
      shell.sound(won ? 'win' : 'lose');
      const current = round;
      setTimeout(() => {
        if (current !== round) return;
        const detail = game.points ? `${t('score')}: ${result}` : `${t('time')}: ${formatTime(seconds)} · ${t('moves')}: ${moves}`;
        shell.show({ title: won ? t(isBest ? 'newBest' : 'win') : isBest ? t('newBest') : words.stuck, detail, actions: [{ label: 'again', run: start }] });
      }, 600);
    };
    const act = (change: (next: State) => boolean): boolean => {
      if (over || shell.blocked) return false;
      const next = copy(state);
      if (!change(next)) return false;
      const [before] = game.progress(state);
      past.push(JSON.stringify(state));
      if (past.length > 500) past.shift();
      turnOver(game, next);
      game.settle?.(next);
      state = next;
      held = null;
      moves++;
      shell.sound(game.progress(state)[0] > before ? 'score' : 'move');
      if (game.won(state)) end(true);
      else if (isStuck(game, state)) {
        if (game.points) end(false);
        else {
          persist();
          const current = round;
          setTimeout(() => current === round && !over && isStuck(game, state) && shell.show({ title: words.stuck, detail: words.detail, actions: [{ label: 'undo', run: back }, { label: 'newGame', run: start }] }), 500);
        }
      } else persist();
      render();
      return true;
    };
    const refuse = (node: HTMLElement) => {
      if (over || shell.blocked) return;
      shell.sound('bad');
      node.classList.remove('no');
      void node.offsetWidth;
      node.classList.add('no');
    };
    let dragged = false;
    const tapPile = (at: number, index: number) => {
      if (dragged || over || shell.blocked) return;
      const node = index >= 0 ? nodes.get(state.piles[at].cards[index])! : slots[at];
      if (held && held.from !== at) {
        const { from, index: first } = held;
        if (act((next) => game.move(next, from, first, at))) return;
        held = null;
      }
      if (act((next) => !!game.press?.(next, at, index))) return;
      if (index < 0 || index < state.piles[at].down) {
        held = null;
        render();
        return;
      }
      if (game.pairs) {
        held = held?.from === at ? null : { from: at, index };
        shell.sound('tap');
        render();
        return;
      }
      const best = steps(game, state).find((step) => step.from === at && step.index === index);
      if (!best || !act((next) => game.move(next, at, index, best.to))) refuse(node);
    };
    const tapCard = (card: number) => {
      const { from, index } = where(card);
      tapPile(from, index);
    };

    // A press without movement stays a click.
    board.addEventListener('pointerdown', (event) => {
      dragged = false;
      const node = (event.target as Element).closest<HTMLElement>('.card');
      if (!node || over || shell.blocked || event.button) return;
      const { from, index } = where(Number(node.dataset.card));
      if (index < state.piles[from].down) return;
      const group = state.piles[from].cards.slice(index).map((card) => nodes.get(card)!);
      const origins = group.map((one) => one.style.transform);
      const start_ = { x: event.clientX, y: event.clientY };
      const follow = (e: PointerEvent) => {
        const dx = e.clientX - start_.x;
        const dy = e.clientY - start_.y;
        if (!dragged && Math.hypot(dx, dy) < 7) return;
        dragged = true;
        group.forEach((one, i) => {
          one.classList.add('held');
          one.style.transform = `translate(${dx}px, ${dy}px) ${origins[i]}`;
          one.style.zIndex = String(900 + i);
        });
      };
      const up = (e: PointerEvent) => {
        window.removeEventListener('pointermove', follow);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (!dragged) return;
        group.forEach((one) => (one.hidden = true));
        const box = board.getBoundingClientRect();
        // The pile whose last card is nearest to the finger takes the cards.
        const near = game.spots(state, tall).map((spot, at) => {
          const last = nodes.get(state.piles[at].cards.at(-1) ?? -1);
          const r = (at === from || !last || last.hidden ? slots[at] : last).getBoundingClientRect();
          const inside = e.clientX > r.left - unit * 0.3 && e.clientX < r.right + unit * 0.3 && (spot.fan === 'down' ? e.clientY > box.top + spot.y * unit * TALL - 8 : e.clientY > r.top - unit * 0.4 && e.clientY < r.bottom + unit * 0.4);
          return { at, inside: inside && at !== from, far: Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) };
        }).filter((one) => one.inside).sort((a, b) => a.far - b.far);
        group.forEach((one) => {
          one.classList.remove('held');
          one.hidden = false;
        });
        if (e.type === 'pointercancel' || !near.some(({ at }) => act((next) => game.move(next, from, index, at)))) render();
        setTimeout(() => (dragged = false));
      };
      window.addEventListener('pointermove', follow);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });

    const start = () => {
      round++;
      shell.hide();
      state = fresh();
      seconds = moves = 0;
      past = [];
      held = null;
      over = false;
      client.start();
      persist();
      makeCards();
      render();
    };
    const back = () => {
      if (!past.length || over || shell.blocked) return;
      state = JSON.parse(past.pop()!);
      held = null;
      moves++;
      persist();
      render();
    };
    shell.button('newGame', 'restart', start);
    const undo = shell.button('undo', 'undo', back);
    const clear = () => board.querySelectorAll('.shine, .aim').forEach((node) => node.classList.remove('shine', 'aim'));
    const flash = (node: HTMLElement | undefined, name: string) => {
      if (!node) return;
      node.classList.remove(name);
      void node.offsetWidth;
      node.classList.add(name);
    };
    shell.tools.append(h('button', { type: 'button', class: 'gp-tool', onclick: () => {
      if (over || shell.blocked) return;
      clear();
      // A card that can go by itself comes first, the stock last.
      const taps = presses(game, state);
      const [best] = taps.some((at) => game.spots(state, tall)[at].kind !== 'stock') ? [] : steps(game, state);
      const face = (at: number) => nodes.get(state.piles[at].cards.at(-1) ?? -1) ?? slots[at];
      if (best) {
        flash(nodes.get(state.piles[best.from].cards[best.index]), 'shine');
        flash(face(best.to), 'aim');
        return;
      }
      const at = taps.find((i) => game.spots(state, tall)[i].kind !== 'stock') ?? taps[0];
      if (at !== undefined) flash(face(at), 'shine');
      else shell.sound('bad');
    } }, t('hint')));
    if (game.spots(state, tall).some((spot) => spot.kind === 'home') && !game.points) shell.tools.append(h('button', { type: 'button', class: 'gp-tool', onclick: () => {
      act((next) => {
        let any = false;
        for (let again = true; again;) {
          again = false;
          const spots = game.spots(next, tall);
          next.piles.forEach((p, from) => {
            if (!p.cards.length || spots[from].kind === 'home' || spots[from].kind === 'stock') return;
            spots.forEach((spot, to) => {
              if (spot.kind !== 'home' || !p.cards.length || p.down >= p.cards.length || !game.move(next, from, p.cards.length - 1, to)) return;
              turnOver(game, next);
              game.settle?.(next);
              again = any = true;
            });
          });
        }
        return any;
      });
    } }, words.collect));
    setInterval(() => {
      if (over || shell.blocked || document.hidden) return;
      seconds++;
      showTime();
      if (seconds % 10 === 0) persist();
    }, 1000);
    new ResizeObserver(() => {
      tall = !!game.tall && shell.stage.clientHeight > shell.stage.clientWidth;
      size = tall ? game.tall! : game;
      unit = Math.min(shell.stage.clientWidth / size.width, shell.stage.clientHeight / (size.height * TALL), 100);
      board.style.cssText = `width:${unit * size.width}px;height:${unit * size.height * TALL}px;--u:${unit}px`;
      render();
    }).observe(shell.stage);
    client.start();
    makeCards();
    render();
  };
  return { default: main, css: base + css };
}
