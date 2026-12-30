## Agent skills

### Issue tracker

Issues and specs live as markdown files under `docs/issues/<feature-slug>/` in this repo. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Linting and formatting

- `npm run lint` — ESLint strict config, see `eslint.config.mjs`
- `npm run prettier-format` / `npm run prettier-check` — Prettier via `scripts/prettier.sh`, defaults, see `.prettierrc.json`
- `npm test` — Node test runner over `test/**/*.test.js`
- `./scripts/install-hooks.sh` — installs the `pre-push` hook (`scripts/pre-push`), which runs `npm run pre-push`

## Code layout

All watchapp JavaScript lives in `src/embeddedjs/main.js` (the single
manifest-registered module): state core, effects, and Piu view in one file.

## Testing

`test/` holds the Node-tier tests of the pure core, run by `npm test`:

- `describe`/`it` from `node:test`.
- A top-level `describe("#<function name>")` per function under test.
- A nested `describe("when <situation>")` per case, holding one `it`.
- A case that would hold a single `it` collapses into one
  `it("when <situation>, it <behaviour>")`, unless the combined line gets long.

## Code style

- Every function gets a JSDoc block: a one-line summary, then `@param` for each parameter (type and units) and `@returns` when it returns a value. Repeating data structures get a `@typedef`. Constants do not get JSDoc.
