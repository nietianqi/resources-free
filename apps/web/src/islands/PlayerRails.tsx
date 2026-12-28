import { useEffect, useState } from 'react';
import GameCard from '../components/GameCard.tsx';
import type { Lang } from '../i18n/config.ts';
import type { UI } from '../i18n/ui.ts';
import type { Card } from '../lib/card.ts';
import { recentPlays } from '../lib/db.ts';
import { forPlayer } from '../lib/recommend.ts';
import { loadCards } from '../lib/search.ts';

interface Props { lang: Lang; t: Pick<UI, 'recent' | 'forYou'> }

/** Recent games and suggestions. First-time visitors see nothing here and download nothing. */
export default function PlayerRails({ lang, t }: Props) {
  const [rails, setRails] = useState<{ title: string; games: Card[] }[]>([]);
  useEffect(() => {
    void (async () => {
      const history = await recentPlays();
      if (!history.length) return;
      const cards = await loadCards(lang).catch(() => []);
      const bySlug = new Map(cards.map((card) => [card.slug, card]));
      setRails([
        { title: t.recent, games: history.flatMap((h) => bySlug.get(h.slug) ?? []).slice(0, 5) },
        { title: t.forYou, games: forPlayer(history, cards, 5) },
      ]);
    })();
  }, [lang]);
  return rails.filter((rail) => rail.games.length).map((rail) => (
    <section key={rail.title} className="mt-10">
      <h2 className="mb-4 text-2xl">{rail.title}</h2>
      <ul className="game-grid">{rail.games.map((game) => <li key={game.slug}><GameCard game={game} lang={lang} /></li>)}</ul>
    </section>
  ));
}
