import Link from "next/link";
import { listGames } from "../lib/db";

export const dynamic = "force-dynamic"; // ask the database on every visit

export default async function Home() {
  const games = await listGames();
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Games</h1>
      {games.length === 0 && <p className="text-zinc-400">No games yet.</p>}
      <ul className="space-y-2">
        {games.map((game) => (
          <li key={game.id}>
            <Link
              href={`/games/${game.id}`}
              className="block rounded-lg bg-zinc-900 p-4 text-lg font-semibold tabular-nums hover:bg-zinc-800"
            >
              {game.away} {game.awayScore} – {game.homeScore} {game.home}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
