import Link from "next/link";
import { notFound } from "next/navigation";
import { listTeamGames } from "../../../lib/db";

export const revalidate = 10; // many visits within 10 seconds share one saved page

// None at build time, which has no database. Each page is saved when first opened.
export function generateStaticParams() {
  return [];
}

export default async function TeamPage({ params }: PageProps<"/teams/[id]">) {
  const { id } = await params;
  const games = await listTeamGames(id);
  if (games.length === 0) notFound();

  return (
    <>
      <h1 className="mb-4 font-display text-3xl uppercase tracking-wide">{id}</h1>
      <ul className="space-y-3">
        {games.map((game) => {
          const away = game.away === id;
          const opponent = away ? game.home : game.away;
          const score = away ? game.awayScore : game.homeScore;
          const theirs = away ? game.homeScore : game.awayScore;
          const result = score > theirs ? "Won" : score < theirs ? "Lost" : "Tied";
          return (
            <li key={game.id}>
              <Link
                href={`/games/${game.id}`}
                className="flex min-h-11 items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5 hover:border-lime-300"
              >
                <span className="font-display text-2xl">{opponent}</span>
                <span className="font-display text-2xl tabular-nums">{`${result} ${score} – ${theirs}`}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
