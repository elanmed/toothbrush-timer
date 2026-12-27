# Spec: Close the app when Expired auto-advances

## Problem Statement

When the **Wait** phase's 30 minutes run out, the watch wakes the app, holds
**Expired** for 4.2 seconds, advances to the **Brush** phase at 2:00 paused —
and leaves that paused screen open on the wrist. The same happens when the
**Brush** phase ends and the timer advances to the **Wait** phase at 30:00.
Being left on a paused screen you didn't ask for means a back press to get
back to the time, and the app is never useful in that state: you press play
when you start brushing, not later.

## Solution

Whenever **Expired** auto-advances to the next **Phase**, the **Timer state**
advances exactly as it does today, and then the app closes back to the
watchface.

## User Stories

1. As someone whose **Wait** phase has just ended, I want the app to close
   after it advances to the **Brush** phase, so that my watchface is back
   without a back press.
2. As someone who has just finished the **Brush** phase, I want the app to
   close after it advances to the **Wait** phase, so that the watchface comes
   back on its own.
3. As someone who brushed with the app open on screen, I want the same close
   when the **Brush** phase expires, so that I don't have to press back.
4. As someone whose watch woke the app in the background, I want it to close
   itself once the cue and dwell are done, so that the app doesn't take over
   the screen afterwards.
5. As someone who glances at my watch after a wakeup, I want the watchface
   there, not the app's paused timer.
6. As someone who opens the app to start the next **Brush** phase, I want to
   see the **Brush** phase paused at 2:00, ready to play.
7. As someone who opens the app after brushing, I want to see the **Wait**
   phase paused at 30:00, so that state is exactly where the timer left it.
8. As someone who presses back manually, I want the state to survive, because
   the auto-advance persisted it before closing.
9. As someone who deliberately swaps phase with the up button, I want the app
   to stay open, because I am interacting with it.
10. As someone who leaves the app closed during brushing, I want the
    90/60/30-second cue wakeups to keep working as they do today, leaving the
    app running after the cue.
11. As someone whose watch was off or the app rehydrated as **Expired**, I want
    the re-armed auto-advance to close the app too, so that behaviour doesn't
    depend on how the **Expired** state was reached.
12. As someone who wants to know why the watchface appeared, I want the exit
    reason to say the app completed its action, so the system shows the
    watchface rather than the app launcher.
13. As someone who checks the timer after a close, I want nothing left
    scheduled, because a paused timer needs no wakeup.
14. As a reader of the codebase, I want the **Auto-advance** term defined in
    `GLOSSARY.md`, so the close rule has vocabulary to hang off.

## Implementation Decisions

- The close is an effect triggered by the auto-advance action, after the
  **Timer state** has advanced. The reducer stays pure and keeps producing the
  same advanced state it produces today.
- Both directions close: **Wait** → **Brush** and **Brush** → **Wait**.
- It applies however the app came to be running: woken by its wakeup, already
  on screen, or rehydrated as **Expired**.
- Closing means exiting the app with exit reason
  `APP_EXIT_ACTION_PERFORMED_SUCCESSFULLY` (1), which returns the user to the
  watchface instead of the launcher.
- The advanced state — the next **Phase**, paused at full duration — is
  persisted before the app exits, so the next launch shows it ready to play.
- Nothing needs cancelling at close: a paused **Timer state** schedules no
  wakeup. The wakeup was already cancelled when **Expired** was entered.
- Unchanged: the up-button phase swap, and the mid-**Brush** wakeup cues at
  90/60/30 seconds, which still leave the app open and playing.
- The 4.2-second **Expired** dwell and the strong-triple vibe are unchanged.
- Vocabulary: **Auto-advance** added to `GLOSSARY.md` — the transition from
  **Expired** to the next **Phase** 4.2 seconds after expiry.

## Testing Decisions

- No new Node tests: the reducer, selectors and rehydrate are untouched, and
  the close is a platform effect observable only in the emulator.
- Verified in the emulator alongside `alloy-port` 06: let the **Brush** phase
  run out and confirm the app returns to the watchface; for the **Wait** →
  **Brush** direction, temporarily shorten the **Wait** phase to check, then
  restore it.
- Reopen the app after each close and confirm it shows the advanced **Phase**
  paused at full duration.
- Good tests here check what the user sees — watchface appears, app reopens
  in the right state — not which module called what.

## Out of Scope

- Closing on mid-**Brush** wakeup cues (90/60/30 seconds) — deliberately left
  as today.
- Changing the **Expired** dwell, the strong-triple vibe, or the cues.
- Any change to the `alloy-port` spec or its tickets.

## Further Notes

- The port is unbuilt, so this feature lands after it: the ticket is blocked by
  `alloy-port` 04 (effects layer) and 06 (emulator verification).
