# 01: Close the app when Expired auto-advances

**What to build:** When **Expired**'s 4.2-second dwell ends, the timer
advances to the next **Phase** and the app closes back to the watchface —
from **Wait** to **Brush** and from **Brush** to **Wait**, whether the app was
woken by its wakeup or was already on screen.

**Blocked by:** `alloy-port` 04 (Implement the effects layer), `alloy-port` 06
(Verify the port in the emulator)

- [ ] Letting the **Brush** phase expire: strong-triple vibe, 4.2-second
      **Expired** dwell, state becomes **Wait** 30:00 paused, app closes and
      the watchface appears.
- [ ] Letting the **Wait** phase expire — woken by wakeup, or open on screen —
      same, landing on **Brush** 2:00 paused, app closes and the watchface
      appears.
- [ ] Reopening the app after either close shows the advanced **Phase** paused
      at full duration.
- [ ] The exit reason is `APP_EXIT_ACTION_PERFORMED_SUCCESSFULLY` (1), so the
      watchface shows rather than the launcher.
- [ ] A timer rehydrated as **Expired** also closes when its auto-advance
      fires.
- [ ] The up-button phase swap and the mid-**Brush** wakeup cues still leave
      the app open.
