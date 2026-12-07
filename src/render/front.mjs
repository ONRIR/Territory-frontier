/**
 * The growth front, and the frame that draws it (T-017a's D-002, D-003, D-005, D-006).
 *
 * A frame is one tick of a counter the caller advances. Nothing here reads a clock: the band's state is a pure
 * function of the counter and the step's diff, so the same counter draws the same bytes and the page's
 * byte-identity tests keep their footing. The page's loop calls `bandAt` on each animation frame and applies the
 * result; the test calls the same function and captures the same frame.
 */

/** The widest the band ever is, in drawing units, at the frame the change lands. */
export const BAND_WIDTH = 7;

/**
 * The tiles whose owner changed between two ownerships, with the owner they changed to.
 *
 * This is the whole input to the band: a comparison of two states the engine already produces, never an
 * interpolated ownership of the drawing's own (D-003).
 */
export function diffOwners(before, after) {
  if (!before || !after) throw new Error('diffOwners needs two ownerships');
  const beforeMap = new Map(before.entries());
  const afterMap = new Map(after.entries());
  const keys = new Set([...beforeMap.keys(), ...afterMap.keys()]);
  const diff = [];
  for (const k of [...keys].sort()) {
    const from = beforeMap.has(k) ? beforeMap.get(k) : null;
    const to = afterMap.has(k) ? afterMap.get(k) : null;
    if (from !== to) diff.push({ tile: k, from, to });
  }
  return diff;
}

/**
 * The band's state at one frame: a pure function of the counter and the diff.
 *
 * It starts at the frame the change lands, widest and fully opaque, and decays to nothing over `framesPerStep`
 * frames, which leaves the settled edge - the merged boundary from the owner map - as the last thing drawn. It
 * never paints ground: it carries no fill, only a stroke, so the picture claims exactly the engine's tiles.
 */
export function bandAt({ diff, frame, framesPerStep }) {
  if (!Array.isArray(diff)) throw new Error('bandAt needs the step diff');
  if (!(framesPerStep > 0)) throw new Error(`bandAt needs a positive framesPerStep, got ${framesPerStep}`);
  if (!Number.isInteger(frame) || frame < 0) throw new Error(`bandAt needs a frame counter at or above 0, got ${frame}`);
  const settled = frame >= framesPerStep;
  const share = settled ? 1 : frame / framesPerStep;
  return {
    frame,
    settled,
    tiles: diff.map((entry) => entry.tile),
    opacity: Number((1 - share).toFixed(4)),
    width: Number((BAND_WIDTH * (1 - share)).toFixed(4)),
  };
}

/**
 * The loop's one step: advance the counter, and say what the frame looks like.
 *
 * `tick` is what the page's animation frame calls, and what a test calls to capture a frame without a browser.
 */
export function nextFrame({ diff, frame, framesPerStep }) {
  const band = bandAt({ diff, frame, framesPerStep });
  return { band, frame: band.settled ? 0 : frame + 1 };
}
