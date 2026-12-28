/** To add a language: add it here, in ui.ts and legal.ts, and in the SDK's strings.ts. */
export const LANGS = {
  en: { label: 'English', hreflang: 'en' },
  zh: { label: '简体中文', hreflang: 'zh-Hans' },
  ja: { label: '日本語', hreflang: 'ja' },
  es: { label: 'Español', hreflang: 'es' },
  pt: { label: 'Português', hreflang: 'pt-BR' },
} as const;

export type Lang = keyof typeof LANGS;
export const DEFAULT_LANG: Lang = 'en';
export const langs = Object.keys(LANGS) as Lang[];

/** Site path for a language. English lives at the root: path('ja', 'games/') is /ja/games/. */
export const path = (lang: Lang, rest = ''): string => `/${lang === DEFAULT_LANG ? '' : `${lang}/`}${rest}`;

/** Value for the [...lang] route parameter. */
export const langParam = (lang: Lang): string | undefined => (lang === DEFAULT_LANG ? undefined : lang);

export const toLang = (param: string | undefined): Lang => (param && param in LANGS ? (param as Lang) : DEFAULT_LANG);
