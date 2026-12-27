# Implement the effects layer

`effects.js` subscribes to the store and mirrors v1's handlers by action type and
state transition:

- Entering playing: subscribe `secondchange`, schedule a wakeup (cancel first).
- Leaving playing: unsubscribe, cancel the wakeup.
- Entering **Expired**: cancel wakeup, `Vibes.pattern` the strong triple, start
  the 4.2s auto-advance timer that dispatches `autoAdvance`.
- `secondElapsed` while playing in Brush phase at 90/60/30: tight triple vibe.
- `wakeupFired`: cancel the wakeup; tight triple if playing in Brush phase with
  `0 < remaining <= 90`.
- Persist state to `localStorage` (`state` key) whenever it changes; keep the
  wakeup id in its own `wakeupId` key, outside redux state.
- `start()` re-arms ticking/wakeup when rehydrated as playing, and re-arms the
  auto-advance when rehydrated as **Expired**.
