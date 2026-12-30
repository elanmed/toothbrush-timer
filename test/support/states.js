import app from "./app.js";

const { TIMER_STATE } = app;

/**
 * @typedef {"brush" | "wait"} Phase - which phase is being timed.
 */

/**
 * @typedef {"paused" | "playing" | "expired"} TimerState - the Timer state.
 */

/**
 * @typedef {object} State - a state record as the reducer holds it.
 * @property {TimerState} timerState - the Timer state the timer is in.
 * @property {Phase} phase - the phase being timed.
 * @property {number} remainingSec - seconds left; authoritative unless playing.
 * @property {number | null} endEpochMs - epoch ms the timer ends at; null
 *   unless playing.
 */

/**
 * Builds a playing timer ending `remainingSec` seconds after `now`.
 * @param {Phase} phase - the phase being timed.
 * @param {number} remainingSec - seconds left at `now`.
 * @param {number} now - epoch ms the timer has `remainingSec` seconds left at.
 * @returns {State} a playing timer with `remainingSec` seconds left at `now`.
 */
export function playingAt(phase, remainingSec, now) {
  return {
    timerState: TIMER_STATE.PLAYING,
    phase,
    remainingSec,
    endEpochMs: now + remainingSec * 1000,
  };
}

/**
 * Builds a paused timer holding `remainingSec` seconds.
 * @param {Phase} phase - the phase being held.
 * @param {number} remainingSec - seconds left.
 * @returns {State} a paused timer holding `remainingSec`.
 */
export function pausedState(phase, remainingSec) {
  return {
    timerState: TIMER_STATE.PAUSED,
    phase,
    remainingSec,
    endEpochMs: null,
  };
}

/**
 * Builds an expired timer at zero seconds.
 * @param {Phase} phase - the phase that ran out.
 * @returns {State} an expired timer at zero seconds.
 */
export function expiredState(phase) {
  return {
    timerState: TIMER_STATE.EXPIRED,
    phase,
    remainingSec: 0,
    endEpochMs: null,
  };
}
