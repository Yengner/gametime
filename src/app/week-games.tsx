import Link from "next/link";
import type { Week } from "../lib/db";
import { weekName } from "../lib/plays";
import { Scoreboard } from "./scoreboard";

// A week's name, links to the season's weeks, and this week's games.
export function WeekGames({ season, week, weeks, games }: Week) {
  return (
    <>
      <h1 className="mb-4 font-display text-3xl uppercase tracking-wide">
        {`${weekName(week)} `}
        <span className="text-slate-400">{season}</span>
      </h1>
      <nav aria-label="Weeks" className="mb-4">
        <ul className="flex flex-wrap gap-2">
          {weeks.map((other) => (
            <li key={other}>
              <Link
                href={`/weeks/${season}/${other}`}
                aria-current={other === week ? "page" : undefined}
                className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-4 text-sm font-medium ${other === week ? "border-lime-300 bg-lime-300 text-slate-950" : "border-slate-800 bg-slate-900 text-lime-300"}`}
              >
                {weekName(other)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <ul className="space-y-3">
        {games.map((game) => (
          <li key={game.id}>
            <Link
              href={`/games/${game.id}`}
              className="block rounded-xl border border-slate-800 bg-slate-900 p-5 hover:border-lime-300"
            >
              <span className="sr-only">{`${game.away} ${game.awayScore} – ${game.homeScore} ${game.home}`}</span>
              <Scoreboard game={game} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
