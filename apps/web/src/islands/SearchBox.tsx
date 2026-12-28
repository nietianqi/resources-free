import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { path, type Lang } from '../i18n/config.ts';
import type { UI } from '../i18n/ui.ts';
import type { Card } from '../lib/card.ts';
import { createSearch, loadCards } from '../lib/search.ts';

interface Props { lang: Lang; t: Pick<UI, 'search' | 'searchHint' | 'noResults' | 'loadFailed'> }
type Search = (query: string) => Card[];

export default function SearchBox({ lang, t }: Props) {
  const field = useRef<HTMLInputElement>(null);
  const listId = useId();
  const search = useRef<Search | null>(null);
  const latest = useRef('');
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Card[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);

  const update = async (value: string) => {
    setQuery(value);
    setActive(-1);
    setOpen(true);
    latest.current = value;
    if (!value.trim()) return setFound(null);
    try {
      search.current ??= createSearch(await loadCards(lang));
      setFailed(false);
      if (latest.current === value) setFound(search.current(value).slice(0, 6));
    } catch {
      setFailed(true);
    }
  };
  // Read input typed into the static form while the React island was loading.
  useEffect(() => {
    const value = field.current?.value;
    if (value && value !== latest.current) void update(value);
  }, []);
  const submit = (event: { preventDefault(): void }) => {
    const hit = found?.[active];
    if (!hit && query.trim()) return; // the form goes to the full results page
    event.preventDefault();
    if (hit) location.href = path(lang, `games/${hit.slug}/`);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') setOpen(false);
    if (!found?.length || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    event.preventDefault();
    setOpen(true);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    setActive((i) => (i + step + found.length + (i < 0 && step < 0 ? 1 : 0)) % found.length);
  };
  const showList = open && query.trim() !== '' && (found !== null || failed);

  return (
    <form action={path(lang, 'games/')} role="search" onSubmit={submit} className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-bar-soft"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>
      <input
        type="search"
        name="q"
        ref={field}
        onChange={(e) => void update(e.target.value)}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
        placeholder={t.searchHint}
        aria-label={t.search}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        className="h-11 w-full rounded-lg bg-bar-field pl-10 pr-3 text-bar-ink placeholder:text-bar-soft"
      />
      <ul id={listId} role="listbox" aria-label={t.search} hidden={!showList} className="absolute inset-x-0 top-12 z-30 rounded-xl border border-line bg-surface p-1 text-ink shadow-lg">
        {failed ? <li className="p-3 text-sm">{t.loadFailed}</li>
          : found?.length === 0 ? <li className="p-3 text-sm">{t.noResults}</li>
          : found?.map((game, i) => (
            <li key={game.slug} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <a href={path(lang, `games/${game.slug}/`)} tabIndex={-1} className={`flex items-center gap-3 rounded-lg p-2 hover:bg-page ${i === active ? 'bg-page' : ''}`}>
                <img src={`/covers/${game.slug}.svg`} alt="" width={64} height={40} className="rounded-md" />
                <span className="font-medium">{game.title}</span>
              </a>
            </li>
          ))}
      </ul>
    </form>
  );
}
