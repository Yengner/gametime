# 003: Saved pages and a health check

## What
- `/games/[id]` and `/games/[id]/scoring` are saved for 10 seconds, so many visits share one page:
  `export const revalidate = 10`, and a `generateStaticParams` that returns an empty list.
- `/` can't be saved whole, because the build has no database. It's still made on every visit, but
  its list of games is saved for 10 seconds with `unstable_cache`.
- `/healthz` answers 200 with the text `ok`. It never uses the database.
- `next.config.ts` gets `expireTime: 3600`.
- The Dockerfile gives `.next` to the `node` user (`COPY --chown=node:node`). Without that, Next.js
  can't save pages to disk and logs an error each time.

## Must not break
- `next build` works without a database.
- Every page shows the same content as before.
- An unknown game answers 404.
- A game nobody has opened yet answers 500 when the database is down.

## How to test it
- The second visit to a game page has the header `x-nextjs-cache: HIT`.
- With the database down, `/healthz` answers 200, and so does a game page that was already opened.
- Three tests in "with the database unreachable" change, because a saved page now keeps working.
  Test a game that was never opened, and expect 500. Don't delete those tests.

## Not included
Live scores, a CDN, new packages, and any change to `theseus.yaml`. A person adds `/healthz` there.
