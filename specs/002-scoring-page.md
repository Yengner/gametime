# 002: Scoring page

## What
- `/games/[id]/scoring` lists only the plays that changed the score, oldest first.
- Each play shows the quarter, clock, team, cleaned-up description and new score.
- The heading shows the teams and final score, with a link back to the game.
- The game page links here with the words "Scoring plays".
- A failed extra point or two-point try isn't listed, because the score didn't change.

## Must not break
- The game page still shows every play.
- An unknown game answers 404. A database failure answers 500, not 200.

## How to test it
- `2025_22_SEA_NE` shows 12 scoring plays, and the last one is 29 – 13.
- A game with no scores says "No scores yet."

## Not included
Live updates, filters, new packages.