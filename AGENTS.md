## Agent skills

### Issue tracker

Issues and specs live as markdown files under `docs/issues/<feature-slug>/` in this repo. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Linting and formatting

- `npm run lint` — ESLint strict config, see `eslint.config.mjs`
- `npm run prettier-format` / `npm run prettier-check` — Prettier via `scripts/prettier.sh`, defaults, see `.prettierrc.json`
- `./scripts/install-hooks.sh` — installs the `pre-push` hook (`scripts/pre-push`), which runs `npm run pre-push`

## Code layout

All watchapp JavaScript lives in `src/embeddedjs/main.js` (the single
manifest-registered module): state core, effects, and Piu view in one file.

## Code style

- Every function gets a JSDoc block: a one-line summary, then `@param` for each parameter (type and units) and `@returns` when it returns a value. Repeating data structures get a `@typedef`. Constants do not get JSDoc.
