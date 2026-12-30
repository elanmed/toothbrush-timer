# Add Node tests for the pure core

`node --test` suites over the pure core in `src/embeddedjs/main.js` (a small
loader stubs the Piu globals and `pebble/*` modules so `main.js` can be
imported in Node):

- reducer: play/pause, ignore-while-busy guards, toggle vs reset, expiry from
  tick and from wakeup, expiry when pausing at zero, both auto-advance branches.
- selectors: time text, fill fraction, icon derivation per timer state, quadrant
  and wakeup cue predicates, wakeup delay at boundary cases (100/75/45/30).
- rehydrate: no saved state, paused, playing still running, playing elapsed,
  already expired.
- store: listener receives `(state, previous, action)`, unsubscribe works.

## Comments

The suite lives in `test/`: `test/support/app.js` installs stand-ins for the
Piu globals and `pebble/button|vibes|wakeup` module hooks (`hooks.js`) before
importing `main.js`, `test/support/states.js` builds the state fixtures, and
`reducer`/`selectors`/`rehydrate`/`store` have one `*.test.js` each. Covered:
the pure core only — effects and view stay untested here.

`package.json` gained `npm test` (`node --test "test/**/*.test.js"`), the
`pre-push` chain now runs it too, and `"type": "module"` was added so Node
reads the `.js` files as ESM without a warning; `npm run build` still succeeds.
`AGENTS.md` documents the runner and the `describe("#fn")`/`describe("when …")`
test layout.
