# Scaffold the Alloy project at the repo root

Set up the Alloy (Moddable) watchapp skeleton so `pebble build` produces a PBW.

- `package.json`: `projectType: "moddable"`, fresh uuid (not v1's
  `0e49e1c8-…`), `displayName: "Toothbrush Timer"`, `targetPlatforms: ["emery"]`,
  `watchapp.watchface: false`, and the five bitmaps copied verbatim from
  `deps/toothbrush-timer-v1/resources/images/` (play, pause, reset, toggle, logo
  with `menuIcon: true`).
- Stock `wscript` from the skill template; `src/c/mdbl.c` verbatim.
- `src/embeddedjs/manifest.json` registering `main`, `store`, `reducer`,
  `actions`, `selectors`, `rehydrate`, `effects`, `constants`.
- Resource ids for the icons follow the `media` declaration order, since
  `PiU`'s `Texture` takes a numeric Pebble resource id.
