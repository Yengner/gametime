import Link from "next/link";
import { notFound } from "next/navigation";
import { findGame, listPlays } from "../../../../lib/db";
import { cleanDescription, quarterName, scoringPlays } from "../../../../lib/plays";

export const dynamic = "force-dynamic"; // ask the database on every visit

export default async function ScoringPage({ params }: PageProps<"/games/[id]/scoring">) {
  const { id } = await params;
  const game = await findGame(id);
  if (!game) notFound();

  const plays = await listPlays(id);
  const scoring = scoringPlays(plays);

  return (
    <>
      <Link href={`/games/${id}`} className="text-sm text-zinc-400 underline">
        Back to game
      </Link>
      <h1 className="my-4 text-center text-3xl font-bold tabular-nums">
        {`${game.away} ${game.awayScore} – ${game.homeScore} ${game.home}`}
      </h1>
      {scoring.size === 0 ? (
        <p className="text-center text-zinc-400">No scores yet.</p>
      ) : (
        <ol className="space-y-2">
          {plays
            .filter((play) => scoring.has(play.seq))
            .map((play) => (
              <li key={play.seq} className="rounded-lg bg-zinc-900 p-3">
                <p className="text-sm tabular-nums text-zinc-400">
                  {[quarterName(play.quarter), play.clock, play.team].filter(Boolean).join(" · ")}
                </p>
                <p className="break-words">{cleanDescription(play.description)}</p>
                <p className="mt-1 font-bold tabular-nums text-amber-300">
                  {`${game.away} ${play.awayScore} – ${play.homeScore} ${game.home}`}
                </p>
              </li>
            ))}
        </ol>
      )}
    </>
  );
}
