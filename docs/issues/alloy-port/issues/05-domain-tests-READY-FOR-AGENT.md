# Add Node tests for the domain modules

`node --test` suites over the pure modules (a small loader maps the bare module
specifiers used by the Moddable manifest to `src/embeddedjs/`):

- reducer: play/pause, ignore-while-busy guards, toggle vs reset, expiry from
  tick and from wakeup, expiry when pausing at zero, both auto-advance branches.
- selectors: time text, fill fraction, icon derivation per timer state, quadrant
  and wakeup cue predicates, wakeup delay at boundary cases (100/75/45/30).
- rehydrate: no saved state, paused, playing still running, playing elapsed,
  already expired.
- store: listener receives `(state, previous, action)`, unsubscribe works.
