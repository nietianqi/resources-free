import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Category } from '@gp/games/schema';
import { site } from '../config/site.ts';
import GameCard from '../components/GameCard.tsx';
import type { Lang } from '../i18n/config.ts';
import { fill, type UI } from '../i18n/ui.ts';
import type { Card } from '../lib/card.ts';
import { createSearch, loadCards } from '../lib/search.ts';

const inputs = ['keyboard', 'mouse', 'touch'] as const;
type Input = (typeof inputs)[number] | '';
type Sort = 'rank' | 'new' | 'name';
interface Props {
  lang: Lang;
  categories: { id: Category; name: string }[];
  t: Pick<UI, 'search' | 'category' | 'anyCategory' | 'anyInput' | 'resetFilters' | 'controls' | 'keyboard' | 'mouse' | 'touch' | 'sort' | 'sortPopular' | 'sortNew' | 'sortName' | 'noResults' | 'results' | 'loadFailed' | 'retry'>;
  /** The static, crawlable list. Shown until a filter is used. */
  children?: ReactNode;
}
const STEP = site.pageSize;

export default function Browser({ lang, categories, t, children }: Props) {
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [input, setInput] = useState<Input>('');
  const [sort, setSort] = useState<Sort>('rank');
  const [cards, setCards] = useState<Card[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(STEP);
  const [ready, setReady] = useState(false);
  const active = query.trim() !== '' || category !== '' || input !== '' || sort !== 'rank';

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    // A visitor can type into the static HTML before the scripts arrive.
    const initial = field.current?.value || params.get('q') || '';
    if (field.current) field.current.value = initial;
    setQuery(initial);
    const wanted = params.get('category') ?? '';
    if (categories.some((c) => c.id === wanted)) setCategory(wanted);
    setInput(inputs.find((id) => id === params.get('input')) ?? '');
    const order = params.get('sort');
    if (order === 'new' || order === 'name') setSort(order);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(location.search);
    for (const key of ['q', 'category', 'input', 'sort']) params.delete(key);
    if (query.trim()) params.set('q', query.trim());
    if (category) params.set('category', category);
    if (input) params.set('input', input);
    if (sort !== 'rank') params.set('sort', sort);
    history.replaceState(history.state, '', location.pathname + (params.size ? `?${params}` : '') + location.hash);
    setLimit(STEP);
  }, [ready, query, category, input, sort]);

  useEffect(() => {
    if (!active || cards || failed) return;
    loadCards(lang).then(setCards, () => setFailed(true));
  }, [active, cards, failed, lang]);

  const search = useMemo(() => (cards ? createSearch(cards) : null), [cards]);
  const shown = useMemo(() => {
    if (!cards || !search) return [];
    const list = (query.trim() ? search(query) : cards).filter((game) =>
      (!category || game.category === category) && (!input || game.input.includes(input)));
    if (sort === 'new') return [...list].sort((a, b) => b.added.localeCompare(a.added) || a.rank - b.rank);
    if (sort === 'name') return [...list].sort((a, b) => a.title.localeCompare(b.title, lang));
    return list;
  }, [cards, search, query, category, input, sort, lang]);

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        <input type="search" className="field min-w-0 flex-[1_1_100%] md:flex-[1_1_14rem]" ref={field} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label={t.search} />
        <select disabled={!ready} className="field min-w-0 max-w-full flex-[1_1_10rem] sm:flex-none" value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t.category}>
          <option value="">{t.anyCategory}</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select disabled={!ready} className="field min-w-0 max-w-full flex-[1_1_10rem] sm:flex-none" value={input} onChange={(e) => setInput(e.target.value as Input)} aria-label={t.controls}>
          <option value="">{t.anyInput}</option>
          {inputs.map((id) => <option key={id} value={id}>{t[id]}</option>)}
        </select>
        <select disabled={!ready} className="field min-w-0 max-w-full flex-[1_1_10rem] sm:flex-none" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t.sort}>
          <option value="rank">{t.sortPopular}</option>
          <option value="new">{t.sortNew}</option>
          <option value="name">{t.sortName}</option>
        </select>
        {active && <button type="button" className="btn-quiet" onClick={() => {
          if (field.current) field.current.value = '';
          setQuery('');
          setInput('');
          setCategory('');
          setSort('rank');
          setFailed(false);
        }}>{t.resetFilters}</button>}
      </div>
      {active && failed && (
        <p className="py-8 text-center">{t.loadFailed} <button type="button" className="btn-quiet ml-2" onClick={() => setFailed(false)}>{t.retry}</button></p>
      )}
      {active && cards && (
        <>
          <p className="mb-4 text-soft" role="status">{shown.length ? fill(t.results, { n: shown.length }) : t.noResults}</p>
          <ul className="game-grid">{shown.slice(0, limit).map((game) => <li key={game.slug}><GameCard game={game} lang={lang} /></li>)}</ul>
          {shown.length > limit && <p className="mt-8 text-center"><button type="button" className="btn-quiet" onClick={() => setLimit(limit + STEP)}>+{Math.min(STEP, shown.length - limit)}</button></p>}
        </>
      )}
      <div hidden={active && (cards !== null || failed)}>{children}</div>
    </>
  );
}
