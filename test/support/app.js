import { registerHooks } from "node:module";

import { load, resolve } from "./hooks.js";

registerHooks({ resolve, load });

/**
 * Does nothing, for stubbing the callbacks `main.js` hands to `watch`.
 */
function noop() {}

globalThis.screen = { width: 200, height: 228 };

globalThis.Texture = class Texture {
  /**
   * Creates a texture of a fixed size; `main.js` only reads its dimensions.
   * @param {number} _resourceId - numeric Pebble resource id, unused here.
   */
  constructor(_resourceId) {
    this.width = 16;
    this.height = 16;
  }
};

// `main.js` only constructs and mutates the Piu classes, so a class that
// ignores its constructor arguments and takes any property is enough.
const PiuObject = class {};

globalThis.Application = PiuObject;

globalThis.Content = PiuObject;

globalThis.Container = PiuObject;

globalThis.Label = PiuObject;

globalThis.Skin = PiuObject;

globalThis.Style = PiuObject;

const items = new Map();

globalThis.localStorage = {
  /**
   * Reads a stored item.
   * @param {string} key - the key to look up.
   * @returns {string | null} the stored value, or null when there is none.
   */
  getItem(key) {
    return items.has(key) ? items.get(key) : null;
  },
  /**
   * Writes a stored item.
   * @param {string} key - the key to write.
   * @param {string} value - the value to store.
   */
  setItem(key, value) {
    items.set(key, String(value));
  },
  /**
   * Drops a stored item.
   * @param {string} key - the key to drop.
   */
  removeItem(key) {
    items.delete(key);
  },
};

globalThis.watch = {
  wake: false,
  addEventListener: noop,
  removeEventListener: noop,
};

const app = await import("../../src/embeddedjs/main.js");

export default app;
