export type Play = {
  seq: number;
  quarter: number;
  clock: string;
  team: string | null;
  down: number | null;
  toGo: number;
  awayScore: number;
  homeScore: number;
  description: string;
};

/** Removes the clock and jersey numbers from a description. */
export function cleanDescription(description: string): string {
  return description
    .replace(/^\(\d*:\d\d\)\s*/, "") // "(12:02) " at the start
    .replace(/^(Timeout #\d+ by \w+) at \d*:\d\d/, "$1") // "Timeout #1 by SEA at 04:21."
    .replace(/\b\d{1,2}-(?=[A-Z][a-z']*\.)/g, ""); // "5-J.Myers"
}

/** The seq of every play that changed the score. Takes plays oldest first. */
export function scoringPlays(plays: Pick<Play, "seq" | "awayScore" | "homeScore">[]): Set<number> {
  const scoring = new Set<number>();
  let away = 0;
  let home = 0;
  for (const play of plays) {
    if (play.awayScore !== away || play.homeScore !== home) scoring.add(play.seq);
    away = play.awayScore;
    home = play.homeScore;
  }
  return scoring;
}

/** Splits plays into runs of the same quarter, keeping their order. */
export function groupByQuarter<T extends Pick<Play, "quarter">>(plays: T[]) {
  const groups: { quarter: number; plays: T[] }[] = [];
  for (const play of plays) {
    const last = groups.at(-1);
    if (last?.quarter === play.quarter) last.plays.push(play);
    else groups.push({ quarter: play.quarter, plays: [play] });
  }
  return groups;
}

export function quarterName(quarter: number): string {
  if (quarter <= 4) return `Quarter ${quarter}`;
  return quarter === 5 ? "Overtime" : `Overtime ${quarter - 4}`;
}

/** "3rd & 4", or nothing for plays without a down, like kickoffs. */
export function downAndDistance({ down, toGo }: Pick<Play, "down" | "toGo">): string | null {
  if (down === null) return null;
  const ordinal = ["1st", "2nd", "3rd", "4th"][down - 1];
  return `${ordinal} & ${toGo}`;
}

/** "Week 15", or the playoff round after week 18. */
export function weekName(week: number): string {
  const rounds: Record<number, string> = { 19: "Wild Card", 20: "Divisional round", 21: "Conference championships", 22: "Super Bowl" };
  return rounds[week] ?? `Week ${week}`;
}
