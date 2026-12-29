# GameTime rules

- Build only what the spec in `specs/` says. If something is unclear, stop and ask.
- Every change needs a test that fails without it.
- Before you say you're done, run `npm test`, `npm run lint` and `npm run build`. For Go changes, run `cd worker && go test ./...`.
- Never weaken, skip or delete a test to make it pass.
- Put values into SQL with `$1`, never by joining strings.
- Don't add a package unless the spec names it.
- You can't commit. When you're done, list what you changed, what you tested, and what you're unsure about.