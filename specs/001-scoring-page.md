# 001: Scoring page

## What
A page at `/games/[id]/scoring` that lists only the plays that changed the score, oldest first. The game page links to it.

## Must not break
- The game page still shows every play.
- An unknown game answers 404. A database failure answers 500, not 200.

## How to test it
- Super Bowl `2025_22_SEA_NE` shows 13 scoring plays, and the last one is 29 – 13.
- A game with no scores says "No scores yet."

## Not included
Live updates, filters, new packages.