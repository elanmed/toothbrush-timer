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
