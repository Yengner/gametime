# GameTime rules

- Build only what the spec in `specs/` says. If something is unclear, stop and ask.
- Every change needs a test that fails without it.
- Before you say you're done, run `npm test`, `npm run lint` and `npm run build`. For Go changes, run `cd worker && go test ./...`.
- Never weaken, skip or delete a test to make it pass.
- Put values into SQL with `$1`, never by joining strings.
- Don't add a package unless the spec names it.
- You can't commit. When you're done, list what you changed, what you tested, and what you're unsure about.

## Lanes

Theseus picks how much testing a change gets from the files it touches: no-ship, quick, standard or careful.
You can ask for a stricter lane, never an easier one.

When you're done, end with one line, like `Lane: careful, because it deletes old games`.

Ask for careful if the change:
- touches sign-in, permissions or personal data
- deletes data, or changes how it's saved
- can't be undone by going back to the last version
- removes or weakens a test

If you're not sure, pick the stricter one.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
