import Link from "next/link";
import { notFound } from "next/navigation";
import { findGame, listPlays } from "../../../../lib/db";
import { cleanDescription, quarterName, scoringPlays } from "../../../../lib/plays";
import { Scoreboard } from "../../../scoreboard";

export const revalidate = 10; // many visits within 10 seconds share one saved page

// None at build time, which has no database. Each page is saved when first opened.
export function generateStaticParams() {
  return [];
}

export default async function ScoringPage({ params }: PageProps<"/games/[id]/scoring">) {
  const { id } = await params;
  const game = await findGame(id);
  if (!game) notFound();

  const plays = await listPlays(id);
  const scoring = scoringPlays(plays);

  return (
    <>
      <Link href={`/games/${id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-lime-300">
        ← Back to game
      </Link>
      <h1 className="sr-only">{`${game.away} ${game.awayScore} – ${game.homeScore} ${game.home}`}</h1>
      <div className="my-3 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <Scoreboard game={game} />
      </div>
      {scoring.size === 0 ? (
        <p className="text-center text-slate-400">No scores yet.</p>
      ) : (
        <ol className="space-y-3">
          {plays
            .filter((play) => scoring.has(play.seq))
            .map((play) => (
              <li key={play.seq} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                <p className="mb-1 text-xs font-medium tabular-nums text-slate-400">
                  {[quarterName(play.quarter), play.clock, play.team].filter(Boolean).join(" · ")}
                </p>
                <p className="break-words leading-relaxed">{cleanDescription(play.description)}</p>
                <p className="mt-2 font-display text-2xl tabular-nums text-amber-300">
                  {`${game.away} ${play.awayScore} – ${play.homeScore} ${game.home}`}
                </p>
              </li>
            ))}
        </ol>
      )}
    </>
  );
}
