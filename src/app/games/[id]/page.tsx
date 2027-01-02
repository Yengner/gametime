import Link from "next/link";
import { notFound } from "next/navigation";
import { findGame, listPlays } from "../../../lib/db";
import { cleanDescription, downAndDistance, groupByQuarter, quarterName, scoringPlays, weekName } from "../../../lib/plays";
import { Scoreboard } from "../../scoreboard";

export const revalidate = 10; // many visits within 10 seconds share one saved page

// None at build time, which has no database. Each page is saved when first opened.
export function generateStaticParams() {
  return [];
}

export default async function GamePage({ params }: PageProps<"/games/[id]">) {
  const { id } = await params;
  const game = await findGame(id);
  if (!game) notFound();

  const plays = await listPlays(id);
  const scoring = scoringPlays(plays);

  return (
    <>
      <Link
        href={`/weeks/${game.season}/${game.week}`}
        className="inline-flex min-h-11 items-center text-sm font-medium text-lime-300"
      >
        {`← ${weekName(game.week)}`}
      </Link>
      <h1 className="sr-only">{`${game.away} ${game.awayScore} – ${game.homeScore} ${game.home}`}</h1>
      <div className="my-3 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <Scoreboard game={game} />
      </div>
      <p className="mb-3 flex justify-between px-5">
        {[game.away, game.home].map((team) => (
          <Link key={team} href={`/teams/${team}`} className="inline-flex min-h-11 items-center text-sm font-medium text-lime-300">
            {`${team} games`}
          </Link>
        ))}
      </p>
      <p className="text-center">
        <Link
          href={`/games/${id}/scoring`}
          className="inline-flex min-h-11 items-center rounded-full bg-lime-300 px-6 font-semibold text-slate-950"
        >
          Scoring plays
        </Link>
      </p>
      {groupByQuarter(plays.toReversed()).map((group) => (
        <section key={group.quarter} className="mt-6">
          <h2 className="sticky top-0 z-10 bg-slate-950 py-2 font-display text-xl uppercase tracking-wide text-lime-300">
            {quarterName(group.quarter)}
          </h2>
          <ol className="space-y-2">
            {group.plays.map((play) => {
              const scored = scoring.has(play.seq);
              const situation = [play.clock, play.team, downAndDistance(play)].filter(Boolean);
              return (
                <li
                  key={play.seq}
                  data-scoring={scored || undefined}
                  className={`rounded-xl border p-4 ${scored ? "border-amber-400 bg-amber-950" : "border-slate-800 bg-slate-900"}`}
                >
                  <p className="mb-1 text-xs font-medium tabular-nums text-slate-400">{situation.join(" · ")}</p>
                  <p className="break-words leading-relaxed">{cleanDescription(play.description)}</p>
                  {scored && (
                    <p className="mt-2 font-display text-2xl tabular-nums text-amber-300">
                      {`${game.away} ${play.awayScore} – ${play.homeScore} ${game.home}`}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </>
  );
}
