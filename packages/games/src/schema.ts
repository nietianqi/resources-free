import { z } from 'zod';

/** Categories appear on the site as soon as one published game uses them. */
export const CATEGORIES = ['match', 'logic', 'cards', 'board', 'words', 'arcade', 'racing', 'defense', 'simulation'] as const;
export type Category = (typeof CATEGORIES)[number];

/** How each kind of diagram is written. Every row or tube is one string. */
const BOARDS = {
  /** Digits are clues, ? is closed, F a mine, S a safe cell. */
  mines: /^[0-8?FS]+$/,
  /** Digits are given, a to i is the digit to place (1 to 9), x a cell that is ruled out, ? a cell the text points at. */
  sudoku: /^[1-9.a-ix?]{9}$/,
  /** Clue, colon, cells: # filled, x empty, + newly filled, - newly empty. */
  nonogram: /^\d+( \d+)*:[.#x+-]+$/,
  /** X is black (the player), O white, * a point the text is about. */
  gomoku: /^[.XO*]+$/,
  /** One tube from bottom to top, A to J are colors. */
  tubes: /^[A-J.]{4}$/,
  /** Numbers separated by spaces, _ is the gap, * after a number marks it. */
  tiles: /^(\d+\*?|_)( (\d+\*?|_))*$/,
} as const;
export type BoardKind = keyof typeof BOARDS;
const width = (row: string, kind: BoardKind) => (kind === 'tiles' ? row.split(' ') : kind === 'nonogram' ? row.split(':')[1] : row).length;

const text = z.object({
  title: z.string().trim().min(2).max(60),
  aliases: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  tagline: z.string().trim().min(8).max(110),
  description: z.string().trim().min(40),
  howTo: z.array(z.string().trim().min(5)).min(2),
  tips: z.array(z.string().trim().min(5)).min(1),
  /** Search result title without the site name. Filled in when the game's own name does not say how it plays. */
  seoTitle: z.string().trim().min(8).max(65).optional(),
  /** Search result text. The tagline is used when this is missing. */
  seoDescription: z.string().trim().min(30).max(170).optional(),
  /** Lets search engines list this language. Set it to true only when the page meets the standard in the README. */
  index: z.boolean().default(false),
  /** Rules and numbers of this very game, checked against its code. */
  facts: z.array(z.string().trim().min(8)).min(2).optional(),
  /** Questions players run into, with an answer. */
  stuck: z.array(z.object({ q: z.string().trim().min(5), a: z.string().trim().min(20) })).min(1).optional(),
  /** One line for each shot-1.webp, shot-2.webp in the game's folder. */
  shots: z.array(z.string().trim().min(8)).max(2).default([]),
  /** Why the game is on the editors' chart. Needed for the first ten ranks. */
  pick: z.string().trim().min(15).max(170).optional(),
  /** Optional worked examples, shown on the game's page. */
  guide: z.object({
    title: z.string().trim().min(5),
    kind: z.enum(Object.keys(BOARDS) as [BoardKind, ...BoardKind[]]).default('mines'),
    steps: z.array(z.object({ board: z.array(z.string()).min(1), text: z.string().trim().min(20) })).min(1),
  }).superRefine(({ kind, steps }, ctx) => steps.forEach(({ board }, i) => {
    if (board.some((row) => !BOARDS[kind].test(row))) ctx.addIssue({ code: 'custom', path: ['steps', i, 'board'], message: `Not a ${kind} board` });
    if (board.some((row) => width(row, kind) !== width(board[0], kind))) ctx.addIssue({ code: 'custom', path: ['steps', i, 'board'], message: 'Rows need the same length' });
  })).optional(),
});

const httpsUrl = z.url({ protocol: /^https$/ }).pipe(z.string().refine((value) => {
  const url = new URL(value);
  return !url.username && !url.password;
}, 'Use a public HTTPS URL without credentials'));

const source = z.discriminatedUnion('type', [
  z.object({ type: z.literal('internal') }),
  z.object({
    type: z.literal('external'),
    /** Page to embed. Must be https and permitted by the licence. */
    url: httpsUrl,
    author: z.string().trim().min(1),
    authorUrl: httpsUrl.optional(),
    /** SPDX id, or a short reference to the publishing agreement. */
    license: z.string().trim().min(1),
    /** True when the game speaks the postMessage protocol of @gp/game-sdk. */
    sdk: z.boolean().default(false),
  }),
]);

/** Code or assets made by someone else and shipped inside a game. Shown on the credits page. */
const material = z.object({
  kind: z.enum(['code', 'art', 'audio', 'font']),
  name: z.string().trim().min(1),
  author: z.string().trim().min(1),
  url: httpsUrl,
  /** With version, for example "CC-BY-4.0". Keep private proof of purchase out of this file. */
  license: z.string().trim().min(2),
  /** What was changed. Required, so that "unchanged" is a decision too. */
  changes: z.string().trim().min(1),
  commercial: z.boolean(),
});

export const gameSchema = z.object({
  status: z.enum(['draft', 'published']).default('draft'),
  category: z.enum(CATEGORIES),
  tags: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1),
  added: z.iso.date(),
  /** Change this only when the text, the rules or the links really changed. It goes into the sitemap. */
  updated: z.iso.date().optional(),
  /** Editor's pick order for the chart. 1 is the top spot. */
  rank: z.int().positive(),
  color: z.string().regex(/^#[0-9a-f]{6}$/),
  scoreUnit: z.enum(['score', 'moves', 'time', 'streak', 'level']).default('score'),
  scoreOrder: z.enum(['high', 'low']).default('high'),
  input: z.array(z.enum(['keyboard', 'mouse', 'touch'])).min(1),
  source,
  /** Empty when everything in the game was made for this site. */
  materials: z.array(material).default([]),
  /** The game answers to ?mode=daily with a puzzle of the day. */
  daily: z.boolean().default(false),
  /** English is required. Other languages fall back to it and stay out of the sitemap. */
  i18n: z.object({ en: text }).catchall(text),
}).superRefine((game, ctx) => {
  if (game.updated && game.updated < game.added) ctx.addIssue({ code: 'custom', path: ['updated'], message: 'updated is before added' });
  if (game.status !== 'published') return;
  for (const [i, { commercial }] of game.materials.entries()) {
    if (!commercial) ctx.addIssue({ code: 'custom', path: ['materials', i, 'commercial'], message: 'A site with ads needs material cleared for commercial use' });
  }
  for (const [lang, copy] of Object.entries(game.i18n)) {
    const lines = [copy.tagline, copy.description, ...copy.howTo, ...copy.tips];
    if (lines.some((line) => /Replace this text|One sentence that says what the player does|^(First rule|Second rule|One useful tip)\.$/.test(line))) {
      ctx.addIssue({ code: 'custom', path: ['i18n', lang], message: 'Replace all template copy before publishing' });
    }
  }
});

export type GameText = z.infer<typeof text>;
export type GameManifest = z.infer<typeof gameSchema>;
export type Game = GameManifest & { slug: string };
