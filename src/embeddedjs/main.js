import {} from "piu/MC";
import Button from "pebble/button";
import Vibes from "pebble/vibes";
import Wakeup from "pebble/wakeup";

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

// Exit reason telling Pebble the app completed its action, so the watchface
// shows instead of the launcher.
export const APP_EXIT_ACTION_PERFORMED_SUCCESSFULLY = 1;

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
 * @typedef {object} Store
 * @property {() => State} getState - returns the current state record.
 * @property {(action: Action) => void} dispatch - applies an action.
 * @property {(listener: (state: State, previous: State, action: Action) => void) => () => void} subscribe - registers a listener.
 */

/**
 * @param {(state: State | undefined, action: Action) => State} reducer - run
 *   on every dispatch.
 * @param {State} [preloadedState] - the starting state; the reducer's default
 *   when omitted.
 * @returns {Store} a store holding the state.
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

const WAKEUP_ID_KEY = "wakeupId";

let effectsStore = null;

let wakeupId = null;

let autoAdvanceTimer = null;

let ticking = false;

/**
 * Reads the wakeup id a previous run persisted.
 * @returns {number | null} the persisted wakeup id, or null when there is
 *   none or it cannot be parsed.
 */
function readWakeupId() {
  const raw = localStorage.getItem(WAKEUP_ID_KEY);
  if (raw === null || raw === undefined) {
    return null;
  }
  const id = Number(raw);
  return Number.isFinite(id) ? id : null;
}

/**
 * Cancels the pending wakeup, if any, and forgets its id.
 */
function cancelWakeup() {
  if (wakeupId !== null) {
    Wakeup.cancel(wakeupId);
    wakeupId = null;
  }
  localStorage.removeItem(WAKEUP_ID_KEY);
}

/**
 * Cancels any pending wakeup and schedules the next one for `state`.
 * @param {State} state - the playing state to schedule for.
 */
function scheduleWakeup(state) {
  cancelWakeup();
  const now = Date.now();
  const delaySec = wakeupDelaySec(state, now);
  try {
    wakeupId = Wakeup.schedule(now + delaySec * 1000, 0, false);
  } catch {
    wakeupId = null;
    return;
  }
  localStorage.setItem(WAKEUP_ID_KEY, String(wakeupId));
}

/**
 * Dispatches a second tick for every `secondchange`.
 */
function handleSecondChange() {
  effectsStore.dispatch(secondElapsed(Date.now()));
}

/**
 * Starts the `secondchange` subscription if it is not running.
 */
function startTicking() {
  if (ticking) {
    return;
  }
  ticking = true;
  watch.addEventListener("secondchange", handleSecondChange);
}

/**
 * Stops the `secondchange` subscription if it is running.
 */
function stopTicking() {
  if (!ticking) {
    return;
  }
  ticking = false;
  watch.removeEventListener("secondchange", handleSecondChange);
}

/**
 * Dispatches **Auto-advance** once the hold on **Expired** is over.
 */
function handleAutoAdvanceTimer() {
  autoAdvanceTimer = null;
  effectsStore.dispatch(autoAdvance(Date.now()));
}

/**
 * Cancels any pending **Auto-advance** timer.
 */
function stopAutoAdvance() {
  if (autoAdvanceTimer === null) {
    return;
  }
  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = null;
}

/**
 * Starts the 4.2s hold on **Expired** before **Auto-advance**.
 */
function startAutoAdvance() {
  stopAutoAdvance();
  autoAdvanceTimer = setTimeout(handleAutoAdvanceTimer, AUTO_ADVANCE_DELAY_MS);
}

/**
 * Writes the state record to `localStorage` when it changed.
 * @param {State} state - the new state record.
 * @param {State} previous - the state record it replaced.
 */
function persist(state, previous) {
  if (state === previous) {
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * Arms the effects a **Timer state** owns: ticking and a wakeup while
 * playing, the **Auto-advance** hold while **Expired**, nothing while paused.
 * @param {State} state - the state to arm.
 */
function armState(state) {
  if (state.timerState === TIMER_STATE.PLAYING) {
    startTicking();
    scheduleWakeup(state);
  } else if (state.timerState === TIMER_STATE.EXPIRED) {
    cancelWakeup();
    startAutoAdvance();
  }
}

/**
 * Disarms what a **Timer state** no longer owns and arms what it entered.
 * @param {State} state - the new state record.
 * @param {State} previous - the state record it replaced.
 */
function handleTransition(state, previous) {
  const wasPlaying = previous.timerState === TIMER_STATE.PLAYING;
  if (wasPlaying && state.timerState !== TIMER_STATE.PLAYING) {
    // Leave the tick running while **Expired**: clearing it from inside the
    // tick callback clears the timer the pebble/global module then reschedules.
    if (state.timerState === TIMER_STATE.PAUSED) {
      stopTicking();
    }
    cancelWakeup();
  }
  if (
    previous.timerState !== TIMER_STATE.EXPIRED &&
    state.timerState === TIMER_STATE.EXPIRED
  ) {
    Vibes.pattern(STRONG_TRIPLE_PATTERN);
  }
  if (state.timerState !== previous.timerState) {
    armState(state);
  }
}

/**
 * Runs the effects keyed to the action that caused a store update.
 * @param {State} state - the new state record.
 * @param {State} previous - the state record it replaced.
 * @param {Action} action - the action that caused the update.
 */
function handleAction(state, previous, action) {
  if (action.type === SECOND_ELAPSED && quadrantCue(state, action.now)) {
    Vibes.pattern(TIGHT_TRIPLE_PATTERN);
  }
  if (action.type === WAKEUP_FIRED) {
    cancelWakeup();
    if (wakeupCue(state, action.now)) {
      Vibes.pattern(TIGHT_TRIPLE_PATTERN);
    }
    if (state.timerState === TIMER_STATE.PLAYING) {
      scheduleWakeup(state);
    }
  }
  if (
    action.type === AUTO_ADVANCE &&
    previous.timerState === TIMER_STATE.EXPIRED
  ) {
    watch.exit(APP_EXIT_ACTION_PERFORMED_SUCCESSFULLY);
  }
}

/**
 * Applies every effect for one store update.
 * @param {State} state - the new state record.
 * @param {State} previous - the state record it replaced.
 * @param {Action} action - the action that caused the update.
 */
function handleStoreUpdate(state, previous, action) {
  persist(state, previous);
  handleTransition(state, previous);
  handleAction(state, previous, action);
}

/**
 * Subscribes effects to `nextStore` and arms them for the rehydrated state.
 * @param {Store} nextStore - the store to react to.
 */
function start(nextStore) {
  effectsStore = nextStore;
  wakeupId = readWakeupId();
  const state = effectsStore.getState();
  effectsStore.subscribe(handleStoreUpdate);
  armState(state);
}

const SIDEBAR_WIDTH = 30;

const ICON_SLOT_COUNT = 3;

const REMAINING_FONT_SIZE = 42;

const DURATION_FONT_SIZE = 20;

const DURATION_PADDING = 10;

const TOGGLE_RESET_SLOT = 0;

const PLAY_PAUSE_SLOT = 2; // Slot 1 stays empty so play/pause sits at the bottom.

const RESOURCE_PLAY = 1;

const RESOURCE_PAUSE = 2;

const RESOURCE_RESET = 3;

const RESOURCE_TOGGLE = 4;

const CONTENT_WIDTH = screen.width - SIDEBAR_WIDTH;

const SLOT_HEIGHT = Math.floor(screen.height / ICON_SLOT_COUNT);

const REMAINING_LABEL_TOP = Math.floor((SLOT_HEIGHT - REMAINING_FONT_SIZE) / 2);

const DURATION_LABEL_TOP =
  screen.height - DURATION_FONT_SIZE - DURATION_PADDING;

/**
 * Creates a hidden sidebar icon from a Pebble bitmap resource, centered in a
 * slot.
 * @param {number} resourceId - numeric Pebble resource id of the bitmap.
 * @param {number} slot - zero-based index of the sidebar slot.
 * @returns {Content} the icon content.
 */
function iconContent(resourceId, slot) {
  const texture = new Texture(resourceId);
  const { width, height } = texture;
  return new Content(null, {
    left: Math.floor((SIDEBAR_WIDTH - width) / 2),
    top: Math.floor(slot * SLOT_HEIGHT + (SLOT_HEIGHT - height) / 2),
    width,
    height,
    skin: new Skin({ texture, width, height }),
    visible: false,
  });
}

const icons = {
  play: iconContent(RESOURCE_PLAY, PLAY_PAUSE_SLOT),
  pause: iconContent(RESOURCE_PAUSE, PLAY_PAUSE_SLOT),
  reset: iconContent(RESOURCE_RESET, TOGGLE_RESET_SLOT),
  toggle: iconContent(RESOURCE_TOGGLE, TOGGLE_RESET_SLOT),
};

const fill = new Content(null, {
  left: 0,
  bottom: 0,
  width: CONTENT_WIDTH,
  height: 0,
  skin: new Skin({ fill: "#ffff00" }),
});

const remainingLabel = new Label(null, {
  left: 0,
  top: REMAINING_LABEL_TOP,
  width: CONTENT_WIDTH,
  height: REMAINING_FONT_SIZE,
  style: new Style({
    font: `${REMAINING_FONT_SIZE}px Leco`,
    color: "black",
    horizontal: "center",
  }),
});

const durationLabel = new Label(null, {
  left: DURATION_PADDING,
  top: DURATION_LABEL_TOP,
  width: CONTENT_WIDTH,
  height: DURATION_FONT_SIZE,
  style: new Style({
    font: `bold ${DURATION_FONT_SIZE}px Leco`,
    color: "black",
    horizontal: "left",
  }),
});

const sidebar = new Container(null, {
  right: 0,
  top: 0,
  width: SIDEBAR_WIDTH,
  height: screen.height,
  skin: new Skin({ fill: "black" }),
  contents: [icons.toggle, icons.reset, icons.play, icons.pause],
});

const store = createStore(reducer, rehydrate(readSavedState(), Date.now()));

/**
 * Applies the selectors for a state to the Piu contents.
 * @param {State} state - the current state record.
 * @param {number} now - current epoch ms.
 */
function render(state, now) {
  remainingLabel.string = remainingText(state, now);
  durationLabel.string = durationText(state);
  fill.height = Math.floor(screen.height * fillFraction(state, now));
  const toggleReset = toggleResetIcon(state);
  icons.toggle.visible = toggleReset === "toggle";
  icons.reset.visible = toggleReset === "reset";
  const playPause = playPauseIcon(state);
  icons.play.visible = playPause === "play";
  icons.pause.visible = playPause === "pause";
}

/**
 * Re-renders the view after a store update.
 * @param {State} state - the new state record.
 */
function handleStoreChange(state) {
  render(state, Date.now());
}

/**
 * Dispatches the intent for a raw button push.
 * @param {number} pressed - 1 when pressed, 0 when released.
 * @param {"up" | "down"} type - which button was pushed.
 */
function handleButton(pressed, type) {
  if (!pressed) {
    return;
  }
  if (type === "up") {
    store.dispatch(upPressed());
    return;
  }
  if (type === "down") {
    store.dispatch(downPressed(Date.now()));
  }
}

/**
 * Dispatches a wakeup at the current time.
 */
function handleWakeup() {
  store.dispatch(wakeupFired(Date.now()));
}

new Application(null, {
  skin: new Skin({ fill: "#aaaaaa" }),
  contents: [fill, remainingLabel, durationLabel, sidebar],
});

render(store.getState(), Date.now());
store.subscribe(handleStoreChange);
start(store);

new Button({
  types: ["up", "down"],
  onPush: handleButton,
});

if (watch.wake) {
  handleWakeup();
}
watch.addEventListener("wakeup", handleWakeup);
