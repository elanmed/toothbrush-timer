# Keep the `secondchange` tick running through **Expired**

When a playing timer expires, the app leaves its `secondchange` subscription in
place for the 4.2s **Expired** dwell and lets it die with the app at exit; only
pausing unsubscribes. Unsubscribing on expiry clears the timer inside
`pebble/global` from that timer's own `#tick` callback, and `#tick` then
reschedules the timer it has just had cleared — `C: xsGetHostData: invalid host
data`, fatal, so the app is killed on the wrist instead of advancing.

## Considered Options

- **Defer the `removeEventListener` out of the tick callback**
  (`setTimeout(…, 0)`): fixes the crash, but a deferred removal can race a
  re-subscribe and leave a duplicate or a missing listener.
- **Drive the tick with our own `setInterval`/`clearInterval`** instead of
  `watch.addEventListener("secondchange")`: avoids the SDK module entirely, but
  loses its 50ms second-boundary alignment.
- **Leave ticking on through Expired** (chosen): one branch in
  `handleTransition`, tick source unchanged. The extra dispatches during the
  dwell are no-ops — the state object is unchanged, so nothing persists, vibes
  or transitions.

## Consequences

- The tick fires at 1Hz for 4.2s while **Expired**, so ticking is no longer
  strictly a **playing**-only effect, though `armState` still only arms it for
  playing.
- The launch path underneath is untouched: `Date.now()` on this port can sit
  ~1s behind the real clock (`time_ms()`'s seconds and milliseconds are out of
  phase), so a launch from the wakeup can still `rehydrate` as playing with
  `remainingSec = 1`. That is now harmless rather than fatal.
- The upstream `#tick`/`#schedule` ordering bug in `pebble/global` remains
  (SDK, not this repo), so the same trap awaits any other listener that
  unsubscribes from inside its own callback.
