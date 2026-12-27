# Toothbrush Timer

A watchapp that times toothbrushing: a short **Brush phase** followed by a long **Wait phase**, repeated.

## Language

**Brush phase**:
The timed period during which the user brushes, 120 seconds long, with quadrant-change cues.
_Avoid_: brush session, active timer, brush duration

**Wait phase**:
The timed period between brushings, 1800 seconds long, during which no quadrant cues are given.
_Avoid_: rest, cooldown, wait duration

**Expired**:
The **Timer state** reached when no time remains, held for 4.2 seconds before the timer advances to the next **Phase**.
_Avoid_: finished, done, paused at zero

**Timer state**:
One of `paused`, `playing`, or **Expired**.
_Avoid_: status, mode

**Auto-advance**:
The transition from **Expired** to the next **Phase**, 4.2 seconds after expiry.
_Avoid_: advance, next phase, swap
