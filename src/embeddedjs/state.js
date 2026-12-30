/** Length of the **Brush phase**, in seconds. */
export const BRUSH_DURATION = 120;

/** Length of the **Wait phase**, in seconds. */
export const WAIT_DURATION = 1800;

/**
 * Seconds left at which a **Brush phase** gives a quadrant-change cue,
 * descending.
 */
export const QUADRANT_BOUNDARIES = [90, 60, 30];

/** How long an **Expired** timer is held before **Auto-advance**, in ms. */
export const AUTO_ADVANCE_DELAY_MS = 4200;

/** Vibe segments (ms) for the long triple that marks an **Expired** timer. */
export const STRONG_TRIPLE_PATTERN = [
  400, 200, 400, 200, 400, 800, 400, 200, 400, 200, 400,
];

/** Vibe segments (ms) for the short triple that marks a quadrant cue. */
export const TIGHT_TRIPLE_PATTERN = [200, 100, 200, 100, 200];

/** The two phases of the timer. */
export const PHASE = { BRUSH: "brush", WAIT: "wait" };

/** The three **Timer state** values. */
export const TIMER_STATE = {
  PAUSED: "paused",
  PLAYING: "playing",
  EXPIRED: "expired",
};

/** Action types, one per action creator below. */
export const UP_PRESSED = "upPressed";
export const DOWN_PRESSED = "downPressed";
export const SECOND_ELAPSED = "secondElapsed";
export const WAKEUP_FIRED = "wakeupFired";
export const AUTO_ADVANCE = "autoAdvance";

/** Key the state record is persisted under in `localStorage`. */
export const STORAGE_KEY = "state";

/** @typedef {"brush" | "wait"} Phase */
/** @typedef {"paused" | "playing" | "expired"} TimerState */

/**
 * @typedef {object} State
 * @property {TimerState} timerState - which **Timer state** the timer is in.
 * @property {Phase} phase - which phase is being timed.
 * @property {number} remainingSec - seconds left; authoritative unless playing.
 * @property {number | null} endEpochMs - epoch ms the timer ends at; null
 *   unless playing.
 */

/**
 * @typedef {object} Action
 * @property {string} type - one of the exported action types above.
 * @property {number} [now] - epoch ms the action was raised at.
 */

/**
 * @typedef {object} SavedState
 * @property {string} timerState - **Timer state** as persisted.
 * @property {string} phase - phase as persisted.
 * @property {number} remainingSec - seconds left when persisted.
 * @property {number | null} endEpochMs - end epoch as persisted.
 */

/**
 * Intent: the user pressed the up button.
 * @returns {Action} an `UP_PRESSED` action.
 */
export function upPressed() {
  return { type: UP_PRESSED };
}

/**
 * Intent: the user pressed the down button.
 * @param {number} now - epoch ms the press happened at.
 * @returns {Action} a `DOWN_PRESSED` action.
 */
export function downPressed(now) {
  return { type: DOWN_PRESSED, now };
}

/**
 * A second has passed on the clock.
 * @param {number} now - epoch ms the tick was observed at.
 * @returns {Action} a `SECOND_ELAPSED` action.
 */
export function secondElapsed(now) {
  return { type: SECOND_ELAPSED, now };
}

/**
 * A scheduled wakeup fired, or the app was launched from one.
 * @param {number} now - epoch ms the wakeup was handled at.
 * @returns {Action} a `WAKEUP_FIRED` action.
 */
export function wakeupFired(now) {
  return { type: WAKEUP_FIRED, now };
}

/**
 * The 4.2s hold on **Expired** is over.
 * @param {number} now - epoch ms the hold ended at.
 * @returns {Action} an `AUTO_ADVANCE` action.
 */
export function autoAdvance(now) {
  return { type: AUTO_ADVANCE, now };
}

/**
 * @param {Phase} phase - the phase to measure.
 * @returns {number} the length of `phase` in seconds.
 */
function durationFor(phase) {
  return phase === PHASE.BRUSH ? BRUSH_DURATION : WAIT_DURATION;
}

/**
 * @param {Phase} phase - the phase to flip.
 * @returns {Phase} the other phase.
 */
function togglePhase(phase) {
  return phase === PHASE.BRUSH ? PHASE.WAIT : PHASE.BRUSH;
}

/**
 * @param {Phase} phase - the phase being held.
 * @param {number} remainingSec - seconds left, within the phase's duration.
 * @returns {State} a paused timer holding `remainingSec`.
 */
function pausedState(phase, remainingSec) {
  return {
    timerState: TIMER_STATE.PAUSED,
    phase,
    remainingSec,
    endEpochMs: null,
  };
}

/**
 * @param {Phase} phase - the phase being timed.
 * @param {number} remainingSec - seconds left when built.
 * @param {number} endEpochMs - epoch ms the phase ends at.
 * @returns {State} a playing timer ending at `endEpochMs`.
 */
function playingState(phase, remainingSec, endEpochMs) {
  return {
    timerState: TIMER_STATE.PLAYING,
    phase,
    remainingSec,
    endEpochMs,
  };
}

/**
 * @param {Phase} phase - the phase that ran out.
 * @returns {State} an **Expired** timer at zero seconds.
 */
function expiredState(phase) {
  return {
    timerState: TIMER_STATE.EXPIRED,
    phase,
    remainingSec: 0,
    endEpochMs: null,
  };
}

/**
 * The shared "no time left" rule: a playing timer at zero is **Expired**.
 * @param {Phase} phase - the phase being timed.
 * @param {number} remaining - seconds left, never negative.
 * @param {number} endEpochMs - epoch ms the phase ends at.
 * @returns {State} a playing timer, or an **Expired** one at zero.
 */
function tickingState(phase, remaining, endEpochMs) {
  return remaining === 0
    ? expiredState(phase)
    : playingState(phase, remaining, endEpochMs);
}

/**
 * @param {State} state - a paused timer.
 * @returns {boolean} whether `state` still sits at the start of its phase.
 */
function isAtFullRemaining(state) {
  return state.remainingSec === durationFor(state.phase);
}

/** The state a fresh app starts in: paused at the start of the Brush phase. */
export const initialState = pausedState(PHASE.BRUSH, BRUSH_DURATION);

/**
 * Whole seconds from `now` until `endEpochMs`, rounded up so that a timer
 * reads zero only once `endEpochMs` has actually passed.
 * @param {number} endEpochMs - epoch ms the timer ends at.
 * @param {number} now - current epoch ms.
 * @returns {number} seconds left, never negative.
 */
function secondsUntil(endEpochMs, now) {
  const remaining = Math.ceil((endEpochMs - now) / 1000);
  return remaining > 0 ? remaining : 0;
}

/**
 * @param {State} state - the timer state.
 * @param {number} now - current epoch ms, used while playing.
 * @returns {number} seconds left, derived from `endEpochMs` while playing.
 */
export function remainingSec(state, now) {
  if (state.timerState !== TIMER_STATE.PLAYING) {
    return state.remainingSec;
  }
  return secondsUntil(state.endEpochMs, now);
}

/**
 * @param {number} sec - a whole number of seconds.
 * @returns {string} that duration as `m:ss`.
 */
function formatTime(sec) {
  const minutes = Math.floor(sec / 60);
  const seconds = sec % 60;
  return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
}

/**
 * @param {State} state - the timer state.
 * @param {number} now - current epoch ms.
 * @returns {string} seconds left as `m:ss`.
 */
export function remainingText(state, now) {
  return formatTime(remainingSec(state, now));
}

/**
 * @param {State} state - the timer state.
 * @returns {string} the current phase's length as `m:ss`.
 */
export function durationText(state) {
  return formatTime(durationFor(state.phase));
}

/**
 * @param {State} state - the timer state.
 * @param {number} now - current epoch ms.
 * @returns {number} fraction of the phase still to run, 0..1.
 */
export function fillFraction(state, now) {
  return remainingSec(state, now) / durationFor(state.phase);
}

/**
 * @param {State} state - the timer state.
 * @returns {"toggle" | "reset" | null} the slot-0 icon, or null while that slot
 *   is hidden, which is every **Timer state** but paused.
 */
export function toggleResetIcon(state) {
  if (state.timerState !== TIMER_STATE.PAUSED) {
    return null;
  }
  return isAtFullRemaining(state) ? "toggle" : "reset";
}

/**
 * @param {State} state - the timer state.
 * @returns {"play" | "pause" | null} the slot-2 icon, or null while that slot
 *   is hidden, which is when the timer is **Expired**.
 */
export function playPauseIcon(state) {
  if (state.timerState === TIMER_STATE.EXPIRED) {
    return null;
  }
  return state.timerState === TIMER_STATE.PLAYING ? "pause" : "play";
}

/**
 * @param {State} state - the timer state.
 * @returns {boolean} whether the timer is playing in the **Brush phase**.
 */
function isBrushing(state) {
  return (
    state.timerState === TIMER_STATE.PLAYING && state.phase === PHASE.BRUSH
  );
}

/**
 * Whether a second tick should give the short quadrant-change vibe.
 * @param {State} state - the timer state.
 * @param {number} now - current epoch ms.
 * @returns {boolean} true while playing in the **Brush phase** with exactly
 *   90, 60 or 30 seconds left.
 */
export function quadrantCue(state, now) {
  if (!isBrushing(state)) {
    return false;
  }
  return QUADRANT_BOUNDARIES.indexOf(remainingSec(state, now)) >= 0;
}

/**
 * Whether a fired wakeup should give the short quadrant-change vibe.
 * @param {State} state - the timer state.
 * @param {number} now - current epoch ms.
 * @returns {boolean} true while playing in the **Brush phase** inside the last
 *   quadrant, with time still left.
 */
export function wakeupCue(state, now) {
  if (!isBrushing(state)) {
    return false;
  }
  const remaining = remainingSec(state, now);
  return remaining > 0 && remaining <= Math.max(...QUADRANT_BOUNDARIES);
}

/**
 * How far ahead to schedule the next wakeup: the next quadrant boundary in the
 * **Brush phase**, otherwise the whole remaining time.
 * @param {State} state - the timer state.
 * @param {number} now - current epoch ms.
 * @returns {number} whole seconds from `now` until the wakeup should fire.
 */
export function wakeupDelaySec(state, now) {
  const remaining = remainingSec(state, now);
  if (state.phase !== PHASE.BRUSH) {
    return remaining;
  }
  for (const boundary of QUADRANT_BOUNDARIES) {
    if (remaining > boundary) {
      return remaining - boundary;
    }
  }
  return remaining;
}

/**
 * @param {State} state - the timer state.
 * @returns {State} the state after an up press: unchanged unless paused,
 *   reset to the phase's start mid-phase, otherwise the other phase.
 */
function handleUpPressed(state) {
  if (state.timerState !== TIMER_STATE.PAUSED) {
    return state;
  }
  const duration = durationFor(state.phase);
  if (!isAtFullRemaining(state)) {
    return pausedState(state.phase, duration);
  }
  const phase = togglePhase(state.phase);
  return pausedState(phase, durationFor(phase));
}

/**
 * @param {State} state - the timer state.
 * @param {number} now - epoch ms of the press.
 * @returns {State} the state after a down press: paused starts playing,
 *   playing pauses or turns **Expired** when no time is left, **Expired** is
 *   left alone.
 */
function handleDownPressed(state, now) {
  if (state.timerState === TIMER_STATE.EXPIRED) {
    return state;
  }
  if (state.timerState === TIMER_STATE.PLAYING) {
    const remaining = remainingSec(state, now);
    return remaining === 0
      ? expiredState(state.phase)
      : pausedState(state.phase, remaining);
  }
  return playingState(
    state.phase,
    state.remainingSec,
    now + state.remainingSec * 1000,
  );
}

/**
 * @param {State} state - the timer state.
 * @param {number} now - epoch ms of the tick or wakeup.
 * @returns {State} the state after a tick or wakeup: `remainingSec`
 *   re-derived, **Expired** once it reaches zero, otherwise unchanged.
 */
function handleTick(state, now) {
  if (state.timerState !== TIMER_STATE.PLAYING) {
    return state;
  }
  return tickingState(state.phase, remainingSec(state, now), state.endEpochMs);
}

/**
 * @param {State} state - the timer state.
 * @param {number} now - epoch ms the hold on **Expired** ended at.
 * @returns {State} the state after **Auto-advance**: an **Expired** Brush
 *   phase plays the Wait phase, an **Expired** Wait phase pauses at the start
 *   of the Brush phase, and anything else is left alone.
 */
function handleAutoAdvance(state, now) {
  if (state.timerState !== TIMER_STATE.EXPIRED) {
    return state;
  }
  const phase = togglePhase(state.phase);
  const duration = durationFor(phase);
  return phase === PHASE.WAIT
    ? playingState(phase, duration, now + duration * 1000)
    : pausedState(phase, duration);
}

/**
 * @param {State} [state] - the current state; the initial state when omitted.
 * @param {Action} action - the action to apply.
 * @returns {State} the next state, the same object when the action is ignored.
 */
export function reducer(state = initialState, action) {
  switch (action.type) {
    case UP_PRESSED:
      return handleUpPressed(state);
    case DOWN_PRESSED:
      return handleDownPressed(state, action.now);
    case SECOND_ELAPSED:
    case WAKEUP_FIRED:
      return handleTick(state, action.now);
    case AUTO_ADVANCE:
      return handleAutoAdvance(state, action.now);
    default:
      return state;
  }
}

/**
 * @returns {SavedState | null} the persisted state record, or null when there
 *   is none or it cannot be parsed.
 */
export function readSavedState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Turns a persisted record into a live state at `now`.
 * @param {SavedState | null} saved - record from `readSavedState`.
 * @param {number} now - current epoch ms.
 * @returns {State} a resumed playing timer, an **Expired** one when an
 *   in-flight timer has elapsed, a restored paused timer, or the initial state
 *   for a record it does not recognise.
 */
export function rehydrate(saved, now) {
  if (saved) {
    const phase = saved.phase === PHASE.WAIT ? PHASE.WAIT : PHASE.BRUSH;
    if (saved.timerState === TIMER_STATE.PLAYING) {
      return tickingState(
        phase,
        secondsUntil(saved.endEpochMs, now),
        saved.endEpochMs,
      );
    }
    if (saved.timerState === TIMER_STATE.EXPIRED) {
      return expiredState(phase);
    }
    if (saved.timerState === TIMER_STATE.PAUSED && saved.remainingSec > 0) {
      return pausedState(phase, saved.remainingSec);
    }
  }
  return { ...initialState };
}

/**
 * @param {(state: State | undefined, action: Action) => State} reducer - run
 *   on every dispatch.
 * @param {State} [preloadedState] - the starting state; the reducer's default
 *   when omitted.
 * @returns {{ getState: () => State, dispatch: (action: Action) => void, subscribe: (listener: (state: State, previous: State, action: Action) => void) => () => void }}
 *   a store holding the state.
 */
export function createStore(reducer, preloadedState) {
  let state =
    preloadedState === undefined
      ? reducer(undefined, { type: "@@INIT" })
      : preloadedState;
  const listeners = [];

  /**
   * @returns {State} the current state.
   */
  function getState() {
    return state;
  }

  /**
   * Applies an action, then tells every listener about it.
   * @param {Action} action - the action to apply.
   */
  function dispatch(action) {
    const previous = state;
    state = reducer(state, action);
    for (const listener of listeners) {
      listener(state, previous, action);
    }
  }

  /**
   * @param {(state: State, previous: State, action: Action) => void} listener
   *   - called on every dispatch with the new state, the state it replaced,
   *   and the action.
   * @returns {() => void} a function to call to stop listening.
   */
  function subscribe(listener) {
    listeners.push(listener);

    /**
     * Removes this listener from the store.
     */
    function unsubscribe() {
      const index = listeners.indexOf(listener);
      if (index >= 0) {
        listeners.splice(index, 1);
      }
    }

    return unsubscribe;
  }

  return { getState, dispatch, subscribe };
}
