/**
 * Module hooks that stand in the Moddable-side modules `main.js` imports, so
 * that it can be imported in Node.
 */

const STUB_URL_PREFIX = "stub:";

// Stub source per module specifier `main.js` imports from the device.
const STUB_SOURCE = {
  "piu/MC": "export {};",
  "pebble/button": "export default class Button {};",
  "pebble/vibes": "export default { pattern() {} };",
  "pebble/wakeup": "export default { schedule: () => 1, cancel() {} };",
};

/**
 * Points a stubbed specifier at a synthetic `stub:` URL.
 * @param {string} specifier - the module specifier being imported.
 * @param {object} context - the loader context.
 * @param {(specifier: string, context: object) => object} nextResolve - the
 *   default resolver.
 * @returns {object} the resolution, synthetic for stubbed specifiers.
 */
export function resolve(specifier, context, nextResolve) {
  if (Object.hasOwn(STUB_SOURCE, specifier)) {
    return { url: `${STUB_URL_PREFIX}${specifier}`, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

/**
 * Serves the stub source for a synthetic `stub:` URL.
 * @param {string} url - the resolved module URL.
 * @param {object} context - the loader context.
 * @param {(url: string, context: object) => object} nextLoad - the default
 *   loader.
 * @returns {object} the stub module, or whatever `nextLoad` returns.
 */
export function load(url, context, nextLoad) {
  if (!url.startsWith(STUB_URL_PREFIX)) {
    return nextLoad(url, context);
  }
  return {
    format: "module",
    source: STUB_SOURCE[url.slice(STUB_URL_PREFIX.length)],
    shortCircuit: true,
  };
}
