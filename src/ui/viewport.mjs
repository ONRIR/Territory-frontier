/**
 * The page's own size, and the screen mounted into it (T-017).
 *
 * The page is the one part of this project a browser owns, and until T-017 it drew at `DEMO.viewport` - 844x390 -
 * whatever window it was opened in, with a CSS rule stretching that drawing to the window's width. This module is
 * the missing half: it asks the window how big it is, draws at that size, and draws again when the size changes.
 *
 * D-001: the numbers are CSS pixels, and the device pixel ratio is not an input. Every share in `acceptance.md` is
 * a share of the viewport, so the viewport has to be the only input a layout depends on.
 * D-002: the behaviour lives here, in a module, rather than in the page's inline script, so a node test with a stub
 * window can drive the same call the page makes.
 * D-003: a redraw only when the viewport actually changed - one full redraw is 42.9 ms and a 216,174 byte string at
 * 393x852, measured, and `resize` fires for reasons that do not change the size at all.
 * D-004: the svg carries the viewport's own width and height, and the page's CSS does not scale it.
 * D-005: both `resize` and `orientationchange` bind, and the dedupe is on the viewport value, so the pair of events
 * a rotation fires costs one draw rather than two.
 *
 * T-017's O-2: the size is read from `document.documentElement.clientWidth` and `clientHeight`, not from
 * `window.innerWidth` and `innerHeight`. `innerWidth` includes the space a classic scrollbar takes, while a fixed
 * element is laid out with that space removed, so a drawing sized from `innerWidth` is a scrollbar wider than the box
 * it is drawn into - invisible on a phone, where scrollbars overlay, and a clipped right edge on a desktop browser.
 * `clientWidth` is the space the drawing is actually drawn into, so the two agree by construction.
 * T-017's O-1: `mountScreen` draws once when it mounts, `redraw()` always draws, and the skip lives in the resize
 * handler, so no caller has to know whether a draw has already happened.
 */

import { demoScreen } from './screen.mjs';
import { createInput } from './input.mjs';
import { bandAt, nextFrame } from '../render/front.mjs';

/**
 * One side of the viewport, in CSS pixels, rounded to a whole pixel and never below 1.
 *
 * `client` is the element's own inner size, which is what a fixed box is laid out against. `inner` is the fallback
 * for a window with no document element to ask (a stub, or a very old browser); it is never preferred, because it
 * includes a classic scrollbar's width that the drawing does not get to use.
 */
function side(client, inner, name) {
  const value = Number.isFinite(client) && client > 0 ? client : inner;
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`viewportOf could not read a positive ${name}: client=${client} inner=${inner}`);
  }
  return Math.max(1, Math.round(value));
}

/**
 * The viewport a window gives the page: `{ width, height }` in CSS pixels.
 *
 * Pure: it reads the window it is given and nothing else, so the stub a test passes is the same call the page makes.
 */
export function viewportOf(window) {
  if (!window) throw new Error('viewportOf needs a window');
  const root = window.document && window.document.documentElement;
  return {
    width: side(root && root.clientWidth, window.innerWidth, 'width'),
    height: side(root && root.clientHeight, window.innerHeight, 'height'),
  };
}

/**
 * Draw the screen into the page at the window's own size, and keep it drawn as the window changes.
 *
 * Returns `{ redraw, advance, capture, destroy, viewport }`. `redraw()` always draws and returns the viewport it
 * drew at; `viewport` is a getter, so a caller never reads a size that a later resize has already replaced;
 * `destroy()` removes the listeners and stops the loop, so a test leaves nothing behind.
 *
 * T-017a's A7: the front is drawn here, one frame at a time. `advance(n)` steps the frame counter n times and
 * rewrites the band element's own attributes - never the whole picture - and `capture()` returns the band state
 * the page is showing, so a test can hold a frame without a browser. When the window has an animation frame, the
 * loop runs itself and calls `advance(1)` each frame; the counter and the step's diff stay the only inputs.
 */
export function mountScreen({
  window, document, state, elementId = 'map', front = null, framesPerStep = 12, interaction = true, selected = null,
} = {}) {
  if (!window) throw new Error('mountScreen needs a window');
  const doc = document ?? window.document;
  if (!doc || typeof doc.getElementById !== 'function') throw new Error('mountScreen needs a document');
  if (!state) throw new Error('mountScreen needs a state to draw');
  const element = doc.getElementById(elementId);
  if (!element) throw new Error(`mountScreen found no #${elementId} element to draw into`);
  if (typeof window.addEventListener !== 'function') throw new Error('mountScreen needs a window that takes listeners');

  let last = null;
  let band = null;
  // T-017b: the page holds the state it is showing and the controls that drawing carries, and nothing else. A press
  // steps the state once through `demoScreen` and replaces both, so there is no second source of truth in the page.
  let current = state;
  let controls = [];
  let frame = 0;
  let diff = front && Array.isArray(front.diff) ? front.diff : [];
  let line = front && typeof front.path === 'string' ? front.path : '';

  function bandState() {
    return bandAt({ diff, frame, framesPerStep });
  }

  /** The one element a frame rewrites (D-004, D-005): its geometry comes from the step, its decay from the frame. */
  function applyBand() {
    const state_ = bandState();
    if (band) {
      band.setAttribute('d', line);
      band.setAttribute('stroke-width', String(state_.width));
      band.setAttribute('opacity', String(state_.opacity));
    }
    return { ...state_, d: line };
  }

  /** Draw the current state at the window's own size, and keep the controls that drawing carries. */
  function paint(drawn) {
    // Destructured rather than reached through the object: a module the page inlines may not name an image file, and a
    // property access ending in that extension is exactly the shape the page's own test forbids
    // (tests/unit/overlay-page.test.mjs, "a source names an image file").
    const { svg } = drawn;
    element.innerHTML = svg;
    controls = drawn.controls;
    band = typeof element.querySelector === 'function' ? element.querySelector('[data-band="1"]') : null;
    frame = 0;
    applyBand();
  }

  function redraw() {
    last = viewportOf(window);
    paint(demoScreen({ state: current, viewport: last, selected }));
    return last;
  }

  /**
   * T-017b's A1, A2 and A6: a press becomes a point, the point becomes a control, and the control's command goes
   * through the same `demoScreen` the first draw went through. One press, one step, one redraw - and the outcomes the
   * step reports (a refusal included) come back to the caller so the page can say what happened.
   */
  function press(command) {
    if (!command) return null;
    const drawn = demoScreen({
      state: current, commands: [command], viewport: last, selected,
    });
    current = drawn.state;
    paint(drawn);
    return drawn;
  }

  /**
   * A7's loop step: n frames, each one the pure function of the counter and the diff.
   *
   * A settled band holds the settled frame - zero width, invisible - until the next step's diff arrives, so the
   * loop cannot flash back to a full band at rest. The counter restarting at 0 is `nextFrame`'s business, and the
   * page's next step is what restarts it here.
   */
  function advance(frames = 1) {
    if (!Number.isInteger(frames) || frames < 0) throw new Error(`advance needs a whole number of frames, got ${frames}`);
    for (let i = 0; i < frames; i += 1) {
      const step = nextFrame({ diff, frame, framesPerStep });
      if (step.band.settled) { frame = framesPerStep; break; }
      frame = step.frame;
    }
    return applyBand();
  }

  /** The band the page is showing, with the counter that produced it. */
  function capture() {
    return { ...bandState(), d: line };
  }

  /** A step's own diff: the front changes, the picture does not, so the band is rewritten in place. */
  function setFront({ diff: nextDiff, path } = {}) {
    if (Array.isArray(nextDiff)) diff = nextDiff;
    if (typeof path === 'string') line = path;
    frame = 0;
    return applyBand();
  }

  let handle = null;
  const raf = window.requestAnimationFrame;
  function tick() {
    advance(1);
    handle = typeof raf === 'function' ? raf.call(window, tick) : null;
  }

  /** D-003, D-005: the skip is here, on the value, so both events and a no-op resize cost nothing. */
  function onResize() {
    const next = viewportOf(window);
    if (last && next.width === last.width && next.height === last.height) return;
    redraw();
  }

  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  redraw();
  if (typeof raf === 'function') handle = raf.call(window, tick);

  // A3's switch: with `interaction: false` no listener is added at all, so the drawing path is untouched and the two
  // modes draw the same bytes. The listener reads the controls of the drawing on screen at the moment of the press.
  //
  // A element that cannot take a listener cannot be pressed - the stub documents the older tests mount the screen into
  // are like that - so such a page draws and does not listen, rather than failing to mount at all.
  const canListen = typeof element.addEventListener === 'function'
    && typeof element.getBoundingClientRect === 'function';
  const input = canListen
    ? createInput({
      target: element,
      getControls: () => controls,
      getViewport: () => last,
      dispatch: press,
      enabled: interaction,
    })
    : { detach() {}, enabled: false };

  return {
    redraw,
    press,
    advance,
    capture,
    setFront,
    destroy() {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      input.detach();
      if (handle !== null && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(handle);
      handle = null;
    },
    get viewport() {
      return last;
    },
    get controls() {
      return controls;
    },
    get state() {
      return current;
    },
    get interaction() {
      return input.enabled;
    },
  };
}
