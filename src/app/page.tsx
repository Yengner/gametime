import { unstable_cache } from "next/cache";
import Link from "next/link";
import { listGames } from "../lib/db";
import { Scoreboard } from "./scoreboard";

export const dynamic = "force-dynamic"; // made on every visit: the build has no database

const savedGames = unstable_cache(listGames, ["games"], { revalidate: 10 });

export default async function Home() {
  const games = await savedGames();
  return (
    <>
      <h1 className="mb-4 font-display text-3xl uppercase tracking-wide">Games</h1>
      {games.length === 0 && <p className="text-slate-400">No games yet.</p>}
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
