import { Pool } from "pg";
import type { Play } from "./plays";

export type Game = { id: string; away: string; home: string; awayScore: number; homeScore: number };

export function databaseUrl(): string {
  return process.env.DATABASE_URL || "postgres://gametime:local-only@127.0.0.1:5434/gametime";
}

let pool: Pool | undefined;

function db(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: databaseUrl(), connectionTimeoutMillis: 5000 });
    // Without a listener, a dropped idle connection would stop the server.
    pool.on("error", (err) => console.error(err));
  }
  return pool;
}

// Each game with the score after its last play.
const games = `
  SELECT g.id, g.away, g.home,
    COALESCE(p.away_score, 0) AS "awayScore", COALESCE(p.home_score, 0) AS "homeScore"
  FROM games g
  LEFT JOIN LATERAL (
    SELECT away_score, home_score FROM plays WHERE game_id = g.id ORDER BY seq DESC LIMIT 1
  ) p ON true`;

export async function listGames(): Promise<Game[]> {
  const { rows } = await db().query<Game>(`${games} ORDER BY g.played_on DESC, g.id`);
  return rows;
}

export async function findGame(id: string): Promise<Game | undefined> {
  const { rows } = await db().query<Game>(`${games} WHERE g.id = $1`, [id]);
  return rows[0];
}

/** The games a team played in, newest first. */
export async function listTeamGames(team: string): Promise<Game[]> {
  const { rows } = await db().query<Game>(`${games} WHERE g.away = $1 OR g.home = $1 ORDER BY g.played_on DESC, g.id`, [team]);
  return rows;
}

/** A game's plays, oldest first. */
export async function listPlays(gameId: string): Promise<Play[]> {
  const { rows } = await db().query<Play>(
    `SELECT seq, quarter, clock, team, down, to_go AS "toGo",
       away_score AS "awayScore", home_score AS "homeScore", description
     FROM plays WHERE game_id = $1 ORDER BY seq`,
    [gameId],
  );
  return rows;
}
