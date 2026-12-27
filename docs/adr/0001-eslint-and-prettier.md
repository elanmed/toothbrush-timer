# ESLint strict rules plus Prettier, hand-assembled

We lint with an ESLint 9 flat config (`eslint.config.mjs`): `@eslint/js`
`recommended` plus a short list of hand-picked strict rules, with inline
Moddable/Piu globals for `src/**` and Node globals for `test/**`. Prettier owns
all formatting and runs with its defaults (empty `.prettierrc.json`). We
deliberately use neither `@stylistic`, `eslint-config-prettier`, nor a prebuilt
third-party config.

## Considered Options

- **typescript-eslint `strictTypeChecked` + `stylisticTypeChecked`**: the
  well-known "strict and stylistic" pair, but TypeScript-only and this is plain
  JS with no Moddable typings.
- **`@stylistic/eslint-plugin`**: every rule it has is formatting, so it
  duplicates Prettier. Without `eslint-config-prettier` to switch the overlap
  off, it flags Prettier's own output (and its defaults — single quotes, no
  semicolons, `stroustrup` braces — Prettier cannot even produce).
- **`eslint-config-strict` / `eslint-config-strictest`**: unmaintained (ESLint 4
  era, legacy `.eslintrc`).
- **`eslint-config-canonical` / `@antfu/eslint-config`**: monolithic; they pull
  in dozens of plugins for frameworks this app does not use, and canonical
  bundles `eslint-config-prettier`.
