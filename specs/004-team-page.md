# 004: Team page

## What
- `/teams/[id]` shows one team's games. The ID is the short name we already use, like `SEA`.
- The heading is the short name. Each game shows the opponent, the score, and "Won", "Lost" or "Tied", with a
  link to the game. Newest first.
- The game page links to both teams, right under the scoreboard.
- The page is saved for 10 seconds, the same way the game page is.

## Must not break
- The home, game and scoring pages show the same content as before, plus the two new links on the game page.
- A team with no games answers 404. `sea` in small letters does too.
- `next build` works without a database.
- A team nobody has opened yet answers 500 when the database is down.

## How to test it
- `/teams/SEA` shows one game: Won, 29 to 13, against NE. `/teams/NE` shows the same game as Lost.
- Both team links on `/games/2025_22_SEA_NE` work.
- `/teams/nope` answers 404.
- The second visit has the header `x-nextjs-cache: HIT`.

## Not included
Full team names, logos, standings, a season record (we only have one game), database changes, new packages, and any
change to `theseus.yaml`. A person adds the page there.
