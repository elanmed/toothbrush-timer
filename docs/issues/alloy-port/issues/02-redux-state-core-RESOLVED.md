# Build the redux state core

One module, `src/embeddedjs/state.js` (manifest-registered as `state`),
holding the whole core and exporting everything the view, effects and tests
need. Watch-global-free except `readSavedState`.

- `constants`: durations (`brush 120`, `wait 1800`), quadrant boundaries
  `[90, 60, 30]`, auto-advance delay 4200ms, the two vibe patterns.
- `actions`: `upPressed()`, `downPressed(now)`, `secondElapsed(now)`,
  `wakeupFired(now)`, `autoAdvance(now)`.
- `reducer`: state `{ timerState, phase, remainingSec, endEpochMs }`, with
  - `upPressed`: ignored unless paused; toggles phase at full remaining,
    otherwise resets remaining to the phase duration.
  - `downPressed`: paused → playing (`endEpochMs = now + remainingSec * 1000`);
    playing → paused with derived remaining, or **Expired** if none left;
    ignored when expired.
  - `secondElapsed` / `wakeupFired`: playing → **Expired** once remaining hits 0.
  - `autoAdvance`: from **Expired**, Brush phase → Wait phase playing; Wait phase
    → Brush phase paused.
- `selectors`: derived remaining, `m:ss` text, fill fraction, toggle/reset and
  play/pause icons (`null` when hidden), quadrant-cue and wakeup-cue
  predicates, wakeup delay (next boundary in Brush phase, plain remaining
  otherwise).
- `rehydrate`: `readSavedState()` plus pure `rehydrate(saved, now)` — resume an
  in-flight timer, clamp elapsed to **Expired**, restore paused, and fall back to
  the initial state for a record it doesn't recognise (unknown **Timer state**,
  or paused with no time left).
- `store`: `createStore(reducer, preloadedState)` with `getState` / `dispatch` /
  `subscribe`; listeners receive `(state, previous, action)`.

## Comments

The core lives in one module rather than the six the spec originally listed
(`constants`, `actions`, `reducer`, `selectors`, `rehydrate`, `store`): the app
is small enough that one dependency-free file reads better than six thin ones, and it drops the module-to-module plumbing. `state` is the manifest
name; `effects` keeps its own module, and `main` stays as before.

The core was later merged into `src/embeddedjs/main.js` alongside the effects
and the view — see ticket 04's comments.
