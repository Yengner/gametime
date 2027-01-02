import { notFound } from "next/navigation";
import { findWeek } from "../../../../lib/db";
import { WeekGames } from "../../../week-games";

export const revalidate = 10; // many visits within 10 seconds share one saved page

// None at build time, which has no database. Each page is saved when first opened.
export function generateStaticParams() {
  return [];
}

// Up to 9 digits, which always fits the database's numbers.
const number = /^[1-9]\d{0,8}$/;

export default async function WeekPage({ params }: PageProps<"/weeks/[season]/[week]">) {
  const { season, week } = await params;
  if (!number.test(season) || !number.test(week)) notFound();

  const found = await findWeek(Number(season), Number(week));
  if (!found) notFound();

  return <WeekGames {...found} />;
}
