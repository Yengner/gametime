// The two teams and their scores, large. The winner stands out; a tie picks neither.
// Screen readers skip this: put the score in plain text next to it.
export function Scoreboard({ game }: { game: { away: string; home: string; awayScore: number; homeScore: number } }) {
  const side = (team: string, score: number, other: number, order: string) => (
    <span
      data-winner={score > other || undefined}
      className={`flex flex-1 items-center justify-between gap-2 ${order} ${score < other ? "text-slate-400" : "text-white"}`}
    >
      <span className={`text-2xl ${score > other ? "text-lime-300" : ""}`}>{team}</span>
      <span className="text-5xl tabular-nums">{score}</span>
    </span>
  );
  return (
    <span aria-hidden="true" className="flex items-center gap-4 font-display leading-none">
      {side(game.away, game.awayScore, game.homeScore, "")}
      <span className="h-10 w-px bg-slate-700" />
      {side(game.home, game.homeScore, game.awayScore, "flex-row-reverse")}
    </span>
  );
}
