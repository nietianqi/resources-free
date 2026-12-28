import { langParam, langs } from '../i18n/config.ts';

/** Static paths for a page that exists once in every language. */
export const langPaths = () => langs.map((lang) => ({ params: { lang: langParam(lang) } }));
