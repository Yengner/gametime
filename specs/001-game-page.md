# 001: Game page

## What
- `/` lists the games in the database, with teams and score. Each links to its game.
- `/games/[id]` shows the teams, the score and every play, newest first, grouped by quarter.
- Each play shows the clock, team, down and distance, and description. Plays that changed the score stand out and show the new score.
- Descriptions don't repeat the clock or show jersey numbers: "(12:02) 5-J.Myers 33 yard field goal" becomes "J.Myers 33 yard field goal", and "Timeout #1 by SEA at 04:21." becomes "Timeout #1 by SEA."- Dark, simple and easy to read on a phone. Use system fonts, not Google Fonts.
- The footer credits nflverse, CC BY 4.0, with a link.

## How
- Read `DATABASE_URL`. Without it, use `postgres://gametime:local-only@127.0.0.1:5434/gametime`.
- In `next.config.ts`, set `cacheComponents` and `partialPrefetching` to false, so a page that fails can answer 500.
- Ask the database on every visit, not during the build.
- Packages allowed: `pg`, `@types/pg`, `vitest`, `@types/node@24`.
- Add an `npm test` script that runs `vitest run`.

## How to test it
- `/games/2025_22_SEA_NE` answers 200, shows SEA 29 – 13 NE, and has 193 plays.
- An unknown game answers 404.
- With `DATABASE_URL` pointing at a closed port, `/` and the game page answer 500.
- Unit tests cover cleaning descriptions and finding scoring plays. This game has 12.

## Not included
The scoring page, live updates, logins, team logos.