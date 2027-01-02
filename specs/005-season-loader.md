# 005: Load a whole season

## What
- `go run . -file <file>` saves every game in the file. Today it saves one.
- `go run . -season 2026` downloads that season and saves it. The address is
  `https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_2026.csv.gz`, with the year changed.
- `-game <id>` still works with both, and saves only that game.
- Each game is saved by itself, all or nothing. If one game is broken, the others are still saved. At the end the
  command names the broken games and fails.
- It prints one line for each game like today, then a total: `saved 241 games, 41954 plays`.

## Must not break
- `go run . -file testdata/super_bowl.csv.gz` still saves that game. DEV and UAT on GitHub both use this command.
- Running it twice gives the same result. Games are replaced, never doubled.
- A game that isn't in the file stays in the database.
- A download that fails, or isn't a 200, changes nothing in the database.
- No change to `schema.sql`.

## How to test it
- `testdata/three_games.csv.gz` has three games from 2026: `2026_16_LA_SEA` (13 to 20), `2026_15_BAL_PIT` (a tie,
  13 to 13, with overtime) and `2026_02_CLE_TB` (23 to 19, stopped for lightning, so some plays have no clock).
- Test the download with a small local server, never with the internet. You can't reach GitHub from the container.
- Test a file where one game has a broken row: the other games are saved, and the command fails and names it.
- The whole season is about 42,000 plays. Read the file once, not once for each game.

## Not included
Running it every night, games that haven't been played yet, new packages, and any page.
