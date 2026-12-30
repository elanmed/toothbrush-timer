import assert from "node:assert/strict";
import { describe, it } from "node:test";

import app from "./support/app.js";
import { expiredState, pausedState, playingAt } from "./support/states.js";

const {
  PHASE,
  autoAdvance,
  downPressed,
  reducer,
  secondElapsed,
  upPressed,
  wakeupFired,
} = app;

const NOW = 1700000000000;

describe("#reducer", () => {
  describe("when the down button is pressed on a paused timer", () => {
    it("plays the brush phase from its start", () => {
      const state = pausedState(PHASE.BRUSH, 120);

      assert.deepEqual(
        reducer(state, downPressed(NOW)),
        playingAt(PHASE.BRUSH, 120, NOW),
      );
    });

    it("resumes the wait phase from the seconds left", () => {
      const state = pausedState(PHASE.WAIT, 600);

      assert.deepEqual(
        reducer(state, downPressed(NOW)),
        playingAt(PHASE.WAIT, 600, NOW),
      );
    });
  });

  describe("when the down button is pressed while playing", () => {
    it("pauses at the seconds left", () => {
      const state = playingAt(PHASE.BRUSH, 90, NOW);

      assert.deepEqual(
        reducer(state, downPressed(NOW + 1000)),
        pausedState(PHASE.BRUSH, 89),
      );
    });
  });

  describe("when the up button is pressed on a paused timer", () => {
    it("resets a mid-phase timer to the start of its phase", () => {
      const state = pausedState(PHASE.WAIT, 600);

      assert.deepEqual(
        reducer(state, upPressed()),
        pausedState(PHASE.WAIT, 1800),
      );
    });

    it("switches from the start of the brush phase to the wait phase", () => {
      const state = pausedState(PHASE.BRUSH, 120);

      assert.deepEqual(
        reducer(state, upPressed()),
        pausedState(PHASE.WAIT, 1800),
      );
    });

    it("switches from the start of the wait phase to the brush phase", () => {
      const state = pausedState(PHASE.WAIT, 1800);

      assert.deepEqual(
        reducer(state, upPressed()),
        pausedState(PHASE.BRUSH, 120),
      );
    });
  });

  it("when the up button is pressed while playing, it does nothing", () => {
    const state = playingAt(PHASE.BRUSH, 90, NOW);

    assert.equal(reducer(state, upPressed()), state);
  });

  it("when the up button is pressed while expired, it does nothing", () => {
    const state = expiredState(PHASE.BRUSH);

    assert.equal(reducer(state, upPressed()), state);
  });

  it("when the down button is pressed while expired, it does nothing", () => {
    const state = expiredState(PHASE.BRUSH);

    assert.equal(reducer(state, downPressed(NOW)), state);
  });

  it("when a second elapses while paused, it does nothing", () => {
    const state = pausedState(PHASE.BRUSH, 90);

    assert.equal(reducer(state, secondElapsed(NOW)), state);
  });

  it("when a second elapses while expired, it does nothing", () => {
    const state = expiredState(PHASE.WAIT);

    assert.equal(reducer(state, secondElapsed(NOW)), state);
  });

  it("when a wakeup fires while paused, it does nothing", () => {
    const state = pausedState(PHASE.BRUSH, 90);

    assert.equal(reducer(state, wakeupFired(NOW)), state);
  });

  it("when a wakeup fires while expired, it does nothing", () => {
    const state = expiredState(PHASE.WAIT);

    assert.equal(reducer(state, wakeupFired(NOW)), state);
  });

  it("when auto-advance fires while paused, it does nothing", () => {
    const state = pausedState(PHASE.BRUSH, 90);

    assert.equal(reducer(state, autoAdvance(NOW)), state);
  });

  it("when auto-advance fires while playing, it does nothing", () => {
    const state = playingAt(PHASE.WAIT, 900, NOW);

    assert.equal(reducer(state, autoAdvance(NOW)), state);
  });

  it("when an unknown action is dispatched, it does nothing", () => {
    const state = pausedState(PHASE.BRUSH, 90);

    assert.equal(reducer(state, { type: "somethingElse" }), state);
  });

  describe("when a second elapses while playing", () => {
    it("re-derives the seconds left from the timer's end", () => {
      const state = playingAt(PHASE.BRUSH, 120, NOW);

      assert.deepEqual(reducer(state, secondElapsed(NOW + 30000)), {
        ...playingAt(PHASE.BRUSH, 120, NOW),
        remainingSec: 90,
      });
    });
  });

  describe("when a second elapses at the end of the timer", () => {
    it("makes the timer expired", () => {
      const state = playingAt(PHASE.BRUSH, 1, NOW);

      assert.deepEqual(
        reducer(state, secondElapsed(NOW + 1000)),
        expiredState(PHASE.BRUSH),
      );
    });
  });

  describe("when a second elapses past the end of the timer", () => {
    it("makes the timer expired", () => {
      const state = playingAt(PHASE.WAIT, 5, NOW);

      assert.deepEqual(
        reducer(state, secondElapsed(NOW + 12000)),
        expiredState(PHASE.WAIT),
      );
    });
  });

  describe("when a wakeup fires at the end of the timer", () => {
    it("makes the timer expired", () => {
      const state = playingAt(PHASE.WAIT, 2, NOW);

      assert.deepEqual(
        reducer(state, wakeupFired(NOW + 2000)),
        expiredState(PHASE.WAIT),
      );
    });
  });

  describe("when the down button is pressed with no time left", () => {
    it("makes the timer expired", () => {
      const state = playingAt(PHASE.BRUSH, 1, NOW);

      assert.deepEqual(
        reducer(state, downPressed(NOW + 1000)),
        expiredState(PHASE.BRUSH),
      );
    });
  });

  describe("when auto-advance fires on an expired timer", () => {
    it("plays the wait phase after the brush phase", () => {
      const state = expiredState(PHASE.BRUSH);

      assert.deepEqual(
        reducer(state, autoAdvance(NOW)),
        playingAt(PHASE.WAIT, 1800, NOW),
      );
    });

    it("pauses at the start of the brush phase after the wait phase", () => {
      const state = expiredState(PHASE.WAIT);

      assert.deepEqual(
        reducer(state, autoAdvance(NOW)),
        pausedState(PHASE.BRUSH, 120),
      );
    });
  });
});
