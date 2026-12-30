import {} from "piu/MC";
import Button from "pebble/button";
import {
  createStore,
  downPressed,
  durationText,
  fillFraction,
  playPauseIcon,
  readSavedState,
  reducer,
  rehydrate,
  remainingText,
  toggleResetIcon,
  upPressed,
  wakeupFired,
} from "state";

/** @typedef {import("state").State} State */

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

const sidebar = new Content(null, {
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

new Button({
  types: ["up", "down"],
  onPush: handleButton,
});

if (watch.wake) {
  handleWakeup();
}
watch.addEventListener("wakeup", handleWakeup);
