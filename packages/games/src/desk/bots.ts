/** Simple players for the tests and for pictures. No game loads this file. */
import * as five from '../five-dice/logic.ts';
import * as words from '../five-letters/logic.ts';
import * as ludo from '../ludo/logic.ts';
import * as domino from '../dominoes/logic.ts';
import * as ladders from '../snakes-and-ladders/logic.ts';
import * as magic from '../magic-square/logic.ts';
import * as twenty from '../make-24/logic.ts';
import * as ten from '../sum-ten/logic.ts';
import * as shut from '../shut-the-box/logic.ts';
import * as many from '../ten-thousand/logic.ts';
import * as back from '../steps-back/logic.ts';
import * as ink from '../color-words/logic.ts';
import * as saying from '../proverb-order/logic.ts';

/** Says which button to press next. Nothing means waiting. */
export type Bot = (s: any, lang: any, note: any) => string | undefined;
export const BOTS: Record<string, Bot> = {
  'five-dice': (s) => {
    if (s.left === 3) return 'roll';
    const free = s.card.map((v: number, i: number) => (v < 0 ? i : -1)).filter((i: number) => i >= 0);
    const worth = (i: number) => five.points(s.dice, i) - (i < 6 ? (i + 1) * 2.2 : [0, 0, 0, 0, 0, 0, 14, 8, 8, 12, 12, 8, 21][i]);
    const best = free.reduce((a: number, b: number) => (worth(b) > worth(a) ? b : a));
    if (!s.left || worth(best) >= 12) return `c${best}`;
    const count = [1, 2, 3, 4, 5, 6].map((n) => s.dice.filter((d: number) => d === n).length);
    const want = count.lastIndexOf(Math.max(...count)) + 1;
    const wrong = s.dice.findIndex((d: number, i: number) => s.keep[i] !== (d === want));
    return wrong >= 0 ? `d${wrong}` : 'roll';
  },
  'pig-dice': (s) => (s.turn ? undefined : s.pot >= Math.min(20, 100 - s.points[0]) ? 'hold' : 'roll'),
  'shut-the-box': (s) => {
    if (s.stuck) return 'next';
    if (!s.dice.length) return shut.single(s) ? 'one' : 'roll';
    const way = shut.ways(s.open, shut.need(s)).filter((w) => s.pick.every((n: number) => w.includes(n))).sort((a, b) => a.length - b.length)[0];
    return `t${way.find((n) => !s.pick.includes(n))}`;
  },
  'ten-thousand': (s) => {
    if (s.turn) return;
    if (!s.dice.length || s.lost) return 'roll';
    const { pick, stop } = many.plan({ ...s, level: 'medium', points: [s.points[1], s.points[0]] });
    const next = pick.find((i) => !s.pick.includes(i));
    return next !== undefined ? `d${next}` : stop ? 'bank' : 'roll';
  },
  'snakes-and-ladders': (s) => (s.turn || s.slide ? undefined : !s.dice.length ? 'roll' : `d${ladders.choice({ ...s, level: 'hard', at: [s.at[1], s.at[0]] }, Math.random)}`),
  ludo: (s) => (s.turn || ludo.stuck(s) ? undefined : !s.die ? 'roll' : `p${ludo.choice({ ...s, level: 'hard' }, () => 0.5)}`),
  dominoes: (s) => {
    if (s.phase === 'end') return 'next';
    if (s.turn) return;
    if (s.held >= 0) return 'e1';
    const list = s.hands[0].map((t: [number, number], i: number) => ({ i, v: domino.fits(s, t).length ? t[0] + t[1] + (t[0] === t[1] ? 3 : 0) : -1 }));
    const best = list.reduce((a: { v: number }, b: { v: number }) => (b.v > a.v ? b : a));
    return best.v < 0 ? 'draw' : `h${best.i}`;
  },
  'word-guess': (s, _, note) => {
    if (s.solved) return 'next';
    note.k = (note.k ?? 0) + 1;
    const key = s.keys.find((k: string) => !s.tried.includes(k) && (note.k % 4 === 0 || s.score > 7 ? !s.word.includes(k) : s.word.includes(k)));
    return `k${key ?? s.keys.find((k: string) => !s.tried.includes(k))}`;
  },
  'five-letters': (s, lang) => {
    const list = words.answers(lang).filter((w) => [...w].every((c) => s.keys.includes(c)) && s.rows.every((r: string) => words.marks(w, r).join() === words.marks(s.word, r).join()));
    return s.draft.length === s.word.length ? 'enter' : `k${list[Math.floor(list.length / 2)][s.draft.length]}`;
  },
  'letter-mix': (s) => `l${s.mix.findIndex((c: string, i: number) => !s.pick.includes(i) && c === s.word[s.pick.length])}`,
  'proverb-order': (s, _, note) => {
    if (saying.done(s)) return 'next';
    note.k = (note.k ?? 0) + 1;
    const right = s.mix.findIndex((p: string, i: number) => p === s.parts[s.used.length] && !s.used.includes(i));
    return `w${note.k % 23 === 0 ? s.mix.findIndex((_: string, i: number) => !s.used.includes(i)) : right}`;
  },
  'make-24': (s, _, note) => {
    // Looks for a first step from which 24 can still be reached.
    const list = s.now.map((v: twenty.Num, i: number) => ({ v, t: 'x', i })).filter((c: { v: unknown }) => c.v);
    if (!note.todo?.length) for (const a of list) for (const b of list) if (a !== b && !note.todo?.length) twenty.OPS.forEach((op, k) => {
      const v = twenty.calc(a.v, b.v, op);
      if (!note.todo?.length && v && twenty.solve([...list.filter((c: unknown) => c !== a && c !== b), { v, t: 'x' }], twenty.OPS)) note.todo = [...(s.pick === a.i ? [] : [`c${a.i}`]), `o${k}`, `c${b.i}`];
    });
    return note.todo?.shift() ?? 'skip';
  },
  'sum-ten': (s, _, note) => {
    if (!note.todo?.length) {
      const f = ten.find(s);
      if (!f) return;
      note.todo = [`g${f[0]}`, `g${f[1]}~`, 'drop~'];
    }
    return note.todo.shift();
  },
  'math-sprint': (s, _, note) => ((s.shown === s.value) !== ((note.k = (note.k ?? 0) + 1) % 11 === 0) ? 'yes' : 'no'),
  'cross-math': (s) => {
    const cell = s.at.findIndex((v: number | null) => v === null);
    return s.pick >= 0 ? `c${cell}` : `t${s.tray.indexOf(s.full[cell])}`;
  },
  'number-pyramid': (s) => {
    const n = s.at.findIndex((v: number | null, i: number) => v !== s.full[i]);
    if (s.pick !== n) return `b${n}`;
    const [now, goal] = [String(s.at[n] ?? ''), String(s.full[n])];
    return goal.startsWith(now) ? `n${goal[now.length]}` : 'back';
  },
  'magic-square': (s, _, note) => {
    if (!note.full) {
      const at = [...s.at];
      const rows = magic.lines(s.size);
      const sum = magic.sum(s.size);
      const go = (): boolean => {
        if (rows.some((l) => { const v = l.map((i) => at[i]); const t = v.reduce((a: number, b) => a + (b ?? 0), 0); return v.includes(null) ? t >= sum : t !== sum; })) return false;
        const i = at.indexOf(null);
        if (i < 0) return true;
        for (let n = 1; n <= at.length; n++) if (!at.includes(n)) {
          at[i] = n;
          if (go()) return true;
          at[i] = null;
        }
        return false;
      };
      go();
      note.full = at;
    }
    const cell = s.at.indexOf(null);
    return s.pick > 0 ? `c${cell}` : `t${note.full[cell]}`;
  },
  'number-hunt': (s) => `g${s.list.indexOf(s.next)}`,
  'next-number': (s, _, note) => (s.seen ? 'next' : `a${(note.k = (note.k ?? 0) + 1) % 7 ? s.four.indexOf(s.answer) : 0}`),
  'steps-back': (s, _, note) => {
    if (s.pressed || !back.same(s) || note.at === s.list.length) return;
    note.at = s.list.length;
    return (note.k = (note.k ?? 0) + 1) % 9 ? 'same' : undefined;
  },
  'odd-one-out': (s, _, note) => `t${(note.k = (note.k ?? 0) + 1) % 12 ? s.odd : (s.odd + 1) % (s.size * s.size)}`,
  'color-words': (s, _, note) => `a${(note.k = (note.k ?? 0) + 1) % 12 ? s.order.indexOf(ink.answer(s)) : 0}`,
  'number-memory': (s) => (s.phase === 'seen' ? 'next' : s.phase === 'type' ? `n${s.length > 8 ? 1 : s.digits[s.typed.length]}` : undefined),
  'tile-memory': (s, _, note) => (s.phase !== 'play' ? undefined : `t${s.stage > 8 || (note.k = (note.k ?? 0) + 1) % 10 === 0 ? [...Array(s.size * s.size).keys()].find((i) => !s.lit.includes(i) && !s.missed.includes(i)) : s.lit.find((i: number) => !s.found.includes(i))}`),
  'reaction-lights': (s) => (s.phase === 'wait' || (s.phase === 'go' && s.ms < 270) ? undefined : 'press'),
  'quick-count': (s) => (s.phase === 'ask' ? `a${s.four.indexOf(s.count) - (s.stage > 9 ? 1 : 0) < 0 ? 1 : s.four.indexOf(s.count) - (s.stage > 9 ? 1 : 0)}` : undefined),
};
