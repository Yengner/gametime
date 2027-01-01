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