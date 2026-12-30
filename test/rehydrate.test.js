import assert from "node:assert/strict";
import { describe, it } from "node:test";

import app from "./support/app.js";
import { expiredState, pausedState, playingAt } from "./support/states.js";

const { PHASE, rehydrate } = app;

const NOW = 1700000000000;

describe("#rehydrate", () => {
  it("when nothing was saved, it restores the initial state", () => {
    assert.deepEqual(rehydrate(null, NOW), pausedState(PHASE.BRUSH, 120));
  });

  it("when the record is unrecognised, it starts fresh", () => {
    const saved = {
      timerState: "somethingElse",
      phase: "brush",
      remainingSec: 30,
      endEpochMs: null,
    };

    assert.deepEqual(rehydrate(saved, NOW), pausedState(PHASE.BRUSH, 120));
  });

  it("when a paused record has no seconds left, it starts fresh", () => {
    const saved = {
      timerState: "paused",
      phase: "brush",
      remainingSec: 0,
      endEpochMs: null,
    };

    assert.deepEqual(rehydrate(saved, NOW), pausedState(PHASE.BRUSH, 120));
  });

  it("when a paused timer was saved, it restores it", () => {
    const saved = {
      timerState: "paused",
      phase: "wait",
      remainingSec: 600,
      endEpochMs: null,
    };

    assert.deepEqual(rehydrate(saved, NOW), pausedState(PHASE.WAIT, 600));
  });

  it("when a playing timer is still running, it resumes from its end", () => {
    const saved = {
      timerState: "playing",
      phase: "brush",
      remainingSec: 120,
      endEpochMs: NOW + 90000,
    };

    assert.deepEqual(rehydrate(saved, NOW), playingAt(PHASE.BRUSH, 90, NOW));
  });

  it("when a playing timer has elapsed, it clamps it to expired", () => {
    const saved = {
      timerState: "playing",
      phase: "wait",
      remainingSec: 5,
      endEpochMs: NOW - 5000,
    };

    assert.deepEqual(rehydrate(saved, NOW), expiredState(PHASE.WAIT));
  });

  it("when an expired timer was saved, it restores it as expired", () => {
    const saved = {
      timerState: "expired",
      phase: "brush",
      remainingSec: 0,
      endEpochMs: null,
    };

    assert.deepEqual(rehydrate(saved, NOW), expiredState(PHASE.BRUSH));
  });
});
