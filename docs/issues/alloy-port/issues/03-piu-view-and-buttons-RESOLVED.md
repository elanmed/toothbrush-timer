# Draw the screen with Piu and wire the buttons

Reproduce v1's layout from `screen` bounds, matching `main_window_load`:

- Light gray background (`#aaaaaa`), 30px black sidebar on the right with 3 icon
  slots; toggle/reset icon in slot 0, play/pause icon in slot 2, each centered.
- Remaining label: `"42px Leco"`, centered, top of slot 0 height.
- Duration label: `"bold 20px Leco"`, left aligned, 10px from bottom-left.
- Yellow fill anchored bottom-left, height = `screen.height * remaining/duration`.
- One `render(state, now)` that applies selectors: text, fill height, and icon
  visibility (no branching on state in the view).
- `pebble/button` on up/down dispatching `upPressed` / `downPressed(Date.now())`.
- Wakeups: dispatch `wakeupFired` from `watch.wake` at launch and from the
  `"wakeup"` event listener.
