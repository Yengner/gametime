# 006: Weeks

With a whole season, the home page would be 31 phone screens long.

## What
- `/` shows only the newest week that has a game, with the week's name as the heading.
- `/weeks/[season]/[week]` shows any other week the same way, like `/weeks/2026/15`.
- Both show links to every week of that season that has games. The week you're on is marked, for screen readers too.
- Names: `Week 15`. After week 18: 19 is `Wild Card`, 20 is `Divisional round`, 21 is `Conference championships`, and
  22 is `Super Bowl`. Show the season next to the name.
- On the game page, "All games" becomes a link to that game's week, with its name.
- Week pages are saved for 10 seconds, the same way team pages are. The home page is still made on every visit, and its
  data is saved for 10 seconds.

## Must not break
- A week without games answers 404. So does `/weeks/2026/abc`.
- The game, scoring and team pages show the same content, apart from that one link.
- `next build` works without a database.
- With the database down, a week that was already opened still works, and one nobody opened answers 500.
- On a phone, the week links fit without making the page scroll sideways, and each one is easy to tap.

## How to test it
- Put your own games in the database for a made-up season, like the team page tests do, and delete them after.
- With games in weeks 1, 2 and 19, the newest is `Wild Card`, and there are three links.
- The newest week is from the newest season, even if an older season has a higher week number.

## Not included
Games that haven't been played, a menu, search, database changes, new packages, and any change to `theseus.yaml`. A
person adds the page there.
