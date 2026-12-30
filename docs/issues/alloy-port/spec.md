# Spec: Recreate Toothbrush Timer v1 in JavaScript

Port `deps/toothbrush-timer-v1` (C, 509 lines of `src/c/main.c`) to an Alloy
(JavaScript) watchapp: same assets, same behavior, with state managed in redux
terms.

## Reference

`deps/toothbrush-timer-v1` is the source of truth for behavior and visuals:
`BRUSH_DURATION 120`, `WAIT_DURATION 1800`, sidebar of 3 icon slots 30px wide,
quadrant cues at 90/60/30 seconds, 4.2s auto-advance after expiry, wakeup
scheduling, persisted state.

## Decisions

- **Runtime**: Alloy (`projectType: "moddable"`), emery only. Alloy exposes
  everything v1 needs: `pebble/vibes` patterns, `pebble/wakeup`, `localStorage`,
  `pebble/button`.
- **Location**: Alloy project at the repo root; the C original stays in `deps/`.
- **Identity**: new uuid, so the JS port and the C original install side by side.
- **UI framework**: Piu (`import {} from "piu/MC"`), not Poco. Labels with
  `"42px Leco"` and `"bold 20px Leco"`, textures from the four icon bitmaps,
  a bottom-anchored `Content` for the yellow fill, sidebar as a `Content`.
  Physical buttons still come from `pebble/button`.
- **Redux layer**: a minimal store (`createStore(reducer, preloadedState)` with
  `getState`/`dispatch`/`subscribe`). The pure core — constants, actions,
  reducer, selectors, rehydrate, store — lives in `src/embeddedjs/main.js`,
  the single manifest-registered module, alongside the effects and the view,
  since the app is small enough that split modules cost more than they buy.
  The view subscribes and re-renders on every state change.
- **Phase is explicit**: `phase: "brush" | "wait"`; the duration is derived from
  it (v1 inferred the phase from `duration_sec`).
- **Time model**: `remainingSec` is derived from `endEpochMs` while playing;
  actions that need the clock carry `now`, so the reducer stays pure. Pausing
  writes the derived remaining back into state.
- **Expired is a timer state**: `timerState: "paused" | "playing" | "expired"`,
  replacing v1's "paused with remaining 0".
- **Buttons dispatch intents**: `upPressed` / `downPressed`; the reducer owns
  both the ignore-while-busy guard and the toggle-vs-reset / play-vs-pause branch.
- **Effects are action-keyed**: the effects code in `main.js` subscribes to the
  store and reacts to action types and state transitions — wakeup
  schedule/cancel, the two vibe patterns, the 4.2s auto-advance timer, the
  `secondchange` subscription, and the `localStorage` write. The wakeup id
  lives in effects, not in redux state.
- **Relaunch**: a pure `rehydrate(saved, now)` resumes an in-flight timer from
  `endEpochMs`, clamps an elapsed one to **Expired**, and restores paused state.
  Additions beyond v1: a rehydrated **Expired** state re-arms the auto-advance
  so the app is not stuck with hidden icons.
- **Tests**: Node-testable pure core (`node --test`), covering the reducer,
  selectors, rehydrate, and store.
- **Vocabulary**: see `GLOSSARY.md` (Brush phase, Wait phase, Expired, Timer state).
