import Link from "next/link";
import { notFound } from "next/navigation";
import { findGame, listPlays } from "../../../lib/db";
import { cleanDescription, downAndDistance, groupByQuarter, quarterName, scoringPlays } from "../../../lib/plays";

export const dynamic = "force-dynamic"; // ask the database on every visit

export default async function GamePage({ params }: PageProps<"/games/[id]">) {
  const { id } = await params;
  const game = await findGame(id);
  if (!game) notFound();

  const plays = await listPlays(id);
  const scoring = scoringPlays(plays);

  return (
    <>
      <Link href="/" className="text-sm text-zinc-400 underline">
        All games
      </Link>
      <h1 className="my-4 text-center text-3xl font-bold tabular-nums">
        {`${game.away} ${game.awayScore} – ${game.homeScore} ${game.home}`}
      </h1>
      <p className="text-center">
        <Link href={`/games/${id}/scoring`} className="underline">
          Scoring plays
        </Link>
      </p>
      {groupByQuarter(plays.toReversed()).map((group) => (
        <section key={group.quarter} className="mt-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-400">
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
                  className={`rounded-lg p-3 ${scored ? "border-l-4 border-amber-400 bg-amber-950" : "bg-zinc-900"}`}
                >
                  <p className="text-sm tabular-nums text-zinc-400">{situation.join(" · ")}</p>
                  <p className="break-words">{cleanDescription(play.description)}</p>
                  {scored && (
                    <p className="mt-1 font-bold tabular-nums text-amber-300">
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
