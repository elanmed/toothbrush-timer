# Verify the port in the emulator

Build, install on emery, and check the behavior end to end; deliver the PBW.

- `pebble build`, `pebble install --emulator emery`, screenshot, and compare
  against v1's `deps/toothbrush-timer-v1/screenshot.png`.
- Click through: down plays (countdown ticks, yellow fill shrinks, pause icon),
  up resets mid-phase, up at full toggles Brush/Wait phase, expiry hides both
  icons, 4.2s later the next phase starts, relaunch resumes a running timer.

## Known issue

A first spike of the Piu app aborted on the emulator with `Chunk allocation:
failed for 68 bytes` / `fxAbort memory full` right after the Moddable mod was
found (XS heap too small for the module set + Piu application). The port needs
memory tuning — fewer/smaller modules, smaller preload, or smaller Piu
display-list/pixel options — before it runs.
