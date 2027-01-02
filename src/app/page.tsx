import { unstable_cache } from "next/cache";
import { findNewestWeek } from "../lib/db";
import { WeekGames } from "./week-games";

export const dynamic = "force-dynamic"; // made on every visit: the build has no database

const savedWeek = unstable_cache(findNewestWeek, ["newest-week"], { revalidate: 10 });

export default async function Home() {
  const week = await savedWeek();
  if (week) return <WeekGames {...week} />;
  return (
    <>
      <h1 className="mb-4 font-display text-3xl uppercase tracking-wide">Games</h1>
      <p className="text-slate-400">No games yet.</p>
    </>
  );
}
