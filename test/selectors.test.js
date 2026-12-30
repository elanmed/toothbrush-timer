import assert from "node:assert/strict";
import { describe, it } from "node:test";

import app from "./support/app.js";
import { expiredState, pausedState, playingAt } from "./support/states.js";

const {
  PHASE,
  durationText,
  fillFraction,
  playPauseIcon,
  quadrantCue,
  remainingText,
  toggleResetIcon,
  wakeupCue,
  wakeupDelaySec,
} = app;

const NOW = 1700000000000;

/**
 * Builds a playing brush timer whose stored seconds contradict its end: it
 * holds 999 seconds left but ends 30 seconds after `NOW`.
 * @returns {object} the stale playing timer.
 */
function stalePlaying() {
  return {
    ...playingAt(PHASE.BRUSH, 30, NOW),
    remainingSec: 999,
  };
}

describe("#remainingText", () => {
  it("when paused, it shows the stored seconds left", () => {
    assert.equal(remainingText(pausedState(PHASE.BRUSH, 75), NOW), "1:15");
  });

  it("when playing, it shows the seconds left at its end", () => {
    assert.equal(remainingText(playingAt(PHASE.BRUSH, 75, NOW), NOW), "1:15");
  });

  it("when 5 seconds are left, it pads them", () => {
    assert.equal(remainingText(pausedState(PHASE.BRUSH, 5), NOW), "0:05");
  });

  it("when part of a second is left, it rounds it up", () => {
    assert.equal(
      remainingText(playingAt(PHASE.WAIT, 60, NOW), NOW + 500),
      "1:00",
    );
  });

  describe("when a playing timer's stored seconds are stale", () => {
    it("shows the seconds derived from the end", () => {
      assert.equal(remainingText(stalePlaying(), NOW), "0:30");
    });
  });
});

describe("#durationText", () => {
  it("when in the brush phase, it shows 2:00", () => {
    assert.equal(durationText(pausedState(PHASE.BRUSH, 75)), "2:00");
  });

  it("when in the wait phase, it shows 30:00", () => {
    assert.equal(durationText(pausedState(PHASE.WAIT, 75)), "30:00");
  });
});

describe("#fillFraction", () => {
  it("when a paused brush timer has 60 seconds left, it is half full", () => {
    assert.equal(fillFraction(pausedState(PHASE.BRUSH, 60), NOW), 0.5);
  });

  describe("when a playing brush timer has 30 seconds left", () => {
    it("is a quarter full", () => {
      assert.equal(fillFraction(playingAt(PHASE.BRUSH, 30, NOW), NOW), 0.25);
    });
  });

  it("when a paused wait timer has 900 seconds left, it is half full", () => {
    assert.equal(fillFraction(pausedState(PHASE.WAIT, 900), NOW), 0.5);
  });

  it("when expired, it is empty", () => {
    assert.equal(fillFraction(expiredState(PHASE.BRUSH), NOW), 0);
  });

  describe("when a playing timer's stored seconds are stale", () => {
    it("fills a quarter of the phase", () => {
      assert.equal(fillFraction(stalePlaying(), NOW), 0.25);
    });
  });
});

describe("#toggleResetIcon", () => {
  describe("when paused at the start of a phase", () => {
    it("shows the toggle icon in the brush phase", () => {
      assert.equal(toggleResetIcon(pausedState(PHASE.BRUSH, 120)), "toggle");
    });

    it("shows the toggle icon in the wait phase", () => {
      assert.equal(toggleResetIcon(pausedState(PHASE.WAIT, 1800)), "toggle");
    });
  });

  it("when paused mid-phase, it shows the reset icon", () => {
    assert.equal(toggleResetIcon(pausedState(PHASE.BRUSH, 90)), "reset");
  });

  it("when playing, it shows no icon", () => {
    assert.equal(toggleResetIcon(playingAt(PHASE.BRUSH, 90, NOW)), null);
  });

  it("when expired, it shows no icon", () => {
    assert.equal(toggleResetIcon(expiredState(PHASE.BRUSH)), null);
  });
});

describe("#playPauseIcon", () => {
  it("when paused, it shows the play icon", () => {
    assert.equal(playPauseIcon(pausedState(PHASE.BRUSH, 90)), "play");
  });

  it("when playing, it shows the pause icon", () => {
    assert.equal(playPauseIcon(playingAt(PHASE.BRUSH, 90, NOW)), "pause");
  });

  it("when expired, it shows no icon", () => {
    assert.equal(playPauseIcon(expiredState(PHASE.BRUSH)), null);
  });
});

describe("#quadrantCue", () => {
  it("when the brush phase hits 90, 60 or 30 seconds left, it fires", () => {
    for (const remaining of [90, 60, 30]) {
      assert.equal(
        quadrantCue(playingAt(PHASE.BRUSH, remaining, NOW), NOW),
        true,
        `${remaining} seconds left`,
      );
    }
  });

  it("when 89 seconds are left, it does not fire", () => {
    assert.equal(quadrantCue(playingAt(PHASE.BRUSH, 89, NOW), NOW), false);
  });

  it("when the wait phase is playing, it does not fire", () => {
    assert.equal(quadrantCue(playingAt(PHASE.WAIT, 90, NOW), NOW), false);
  });

  it("when paused, it does not fire", () => {
    assert.equal(quadrantCue(pausedState(PHASE.BRUSH, 90), NOW), false);
  });

  it("when expired, it does not fire", () => {
    assert.equal(quadrantCue(expiredState(PHASE.BRUSH), NOW), false);
  });
});

describe("#wakeupCue", () => {
  it("when the brush phase has 60 seconds left, it fires", () => {
    assert.equal(wakeupCue(playingAt(PHASE.BRUSH, 60, NOW), NOW), true);
  });

  it("when the brush phase has 90 seconds left, it fires", () => {
    assert.equal(wakeupCue(playingAt(PHASE.BRUSH, 90, NOW), NOW), true);
  });

  it("when no time is left, it does not fire", () => {
    assert.equal(wakeupCue(playingAt(PHASE.BRUSH, 0, NOW), NOW), false);
  });

  it("when 91 seconds are left, it does not fire", () => {
    assert.equal(wakeupCue(playingAt(PHASE.BRUSH, 91, NOW), NOW), false);
  });

  it("when the wait phase is playing, it does not fire", () => {
    assert.equal(wakeupCue(playingAt(PHASE.WAIT, 60, NOW), NOW), false);
  });

  it("when paused, it does not fire", () => {
    assert.equal(wakeupCue(pausedState(PHASE.BRUSH, 60), NOW), false);
  });

  it("when expired, it does not fire", () => {
    assert.equal(wakeupCue(expiredState(PHASE.BRUSH), NOW), false);
  });
});

describe("#wakeupDelaySec", () => {
  it("when the brush phase has 100 seconds left, it delays 10 seconds", () => {
    assert.equal(wakeupDelaySec(playingAt(PHASE.BRUSH, 100, NOW), NOW), 10);
  });

  it("when the brush phase has 75 seconds left, it delays 15 seconds", () => {
    assert.equal(wakeupDelaySec(playingAt(PHASE.BRUSH, 75, NOW), NOW), 15);
  });

  it("when the brush phase has 45 seconds left, it delays 15 seconds", () => {
    assert.equal(wakeupDelaySec(playingAt(PHASE.BRUSH, 45, NOW), NOW), 15);
  });

  it("when the brush phase has 90 seconds left, it delays 30 seconds", () => {
    assert.equal(wakeupDelaySec(playingAt(PHASE.BRUSH, 90, NOW), NOW), 30);
  });

  it("when the brush phase has 30 seconds left, it delays the rest", () => {
    assert.equal(wakeupDelaySec(playingAt(PHASE.BRUSH, 30, NOW), NOW), 30);
  });

  it("when the wait phase is playing, it delays the rest", () => {
    assert.equal(wakeupDelaySec(playingAt(PHASE.WAIT, 600, NOW), NOW), 600);
  });

  describe("when a playing timer's stored seconds are stale", () => {
    it("delays to its remaining time", () => {
      assert.equal(wakeupDelaySec(stalePlaying(), NOW), 30);
    });
  });
});
