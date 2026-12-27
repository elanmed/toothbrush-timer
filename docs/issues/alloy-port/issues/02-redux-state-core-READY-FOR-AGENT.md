# Build the redux state core

Pure, watch-global-free modules under `src/embeddedjs/`:

- `constants.js`: durations (`brush 120`, `wait 1800`), quadrant boundaries
  `[90, 60, 30]`, auto-advance delay 4200ms, the two vibe patterns.
- `actions.js`: `upPressed()`, `downPressed(now)`, `secondElapsed(now)`,
  `wakeupFired(now)`, `autoAdvance(now)`.
- `reducer.js`: state `{ timerState, phase, remainingSec, endEpochMs }`, with
  - `upPressed`: ignored unless paused; toggles phase at full remaining,
    otherwise resets remaining to the phase duration.
  - `downPressed`: paused → playing (`endEpochMs = now + remainingSec * 1000`);
    playing → paused with derived remaining, or **Expired** if none left;
    ignored when expired.
  - `secondElapsed` / `wakeupFired`: playing → **Expired** once remaining hits 0.
  - `autoAdvance`: from **Expired**, Brush phase → Wait phase playing; Wait phase
    → Brush phase paused.
- `selectors.js`: derived remaining, `m:ss` text, fill fraction, toggle/reset and
  play/pause icons (`null` when hidden), quadrant-cue and wakeup-cue predicates,
  wakeup delay (next boundary in Brush phase, plain remaining otherwise).
- `rehydrate.js`: `readSavedState()` plus pure `rehydrate(saved, now)` — resume an
  in-flight timer, clamp elapsed to **Expired**, restore paused.
- `store.js`: `createStore(reducer, preloadedState)` with `getState` / `dispatch` /
  `subscribe`; listeners receive `(state, previous, action)`.
