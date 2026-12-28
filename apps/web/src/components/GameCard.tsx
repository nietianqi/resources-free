import { path, type Lang } from '../i18n/config.ts';
import type { Card } from '../lib/card.ts';

interface Props { game: Card; lang: Lang; big?: boolean; eager?: boolean; note?: string }

/** Rendered to plain HTML on static pages and reused inside islands. */
export default function GameCard({ game, lang, big, eager, note }: Props) {
  return (
    <a href={path(lang, `games/${game.slug}/`)} className="group block">
      <span className="relative block overflow-hidden rounded-xl bg-line">
        <img
          src={`/covers/${game.slug}.svg`}
          alt=""
          width={640}
          height={400}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className="aspect-[8/5] w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
        />
      </span>
      <span className={`mt-2 block font-display font-bold leading-tight group-hover:text-link ${big ? 'text-2xl' : 'text-base'}`}>{game.title}</span>
      {big && <span className="mt-1 block text-soft">{game.tagline}</span>}
      {note && <span className="mt-1 block text-sm leading-snug text-soft">{note}</span>}
    </a>
  );
}
