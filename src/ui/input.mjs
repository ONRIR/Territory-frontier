/**
 * The press (A1, A4).
 *
 * The page drew a picture and nothing listened to it. This module is the listening half, and it is three small
 * functions rather than a handler: a pointer position becomes the drawing's own coordinates, a point becomes the
 * control whose rectangle contains it, and one listener turns a press into that control's command.
 *
 * Two rules keep it honest (T-017b's plan, step 1):
 *
 * - **The geometry is the drawn geometry.** `hitTest` tests against the rectangles `controlsFor` produced, which are
 *   the rectangles `layoutHud` laid out and `drawHits` drew. There is no second table of boxes anywhere, so a control
 *   cannot be pressed where it is not drawn.
 * - **A press is a dispatched event, never a call.** `createInput` adds exactly one listener and calls the handler the
 *   browser calls; the tests dispatch a `pointerdown` at a rectangle's centre, so a test cannot pass by calling the
 *   handler the page would have called.
 *
 * D-002 of T-017: the drawing carries the viewport's own width and height and the page does not scale it, so the map
 * from a pointer position to a drawing coordinate is the element's own box - and the scale factor is kept anyway, so a
 * page that is ever scaled maps correctly instead of being wrong by the scale.
 */

/** A number that is not a number is a bug in the caller, not a press at (0, 0). */
function finite(value, name) {
  if (!Number.isFinite(value)) throw new Error(`a press needs a finite ${name}, got ${value}`);
  return value;
}

/**
 * A pointer position in the drawing's own coordinates.
 *
 * `rect` is the element's bounding rectangle (`left`, `top`, `width`, `height`), `viewport` the size the screen was
 * drawn at. Pure: numbers in, numbers out, no DOM, so the mapping is tested without a browser.
 */
export function toViewportPoint({ clientX, clientY, rect, viewport } = {}) {
  finite(clientX, 'clientX');
  finite(clientY, 'clientY');
  if (!rect) throw new Error('toViewportPoint needs the element\'s rectangle');
  if (!viewport || !(viewport.width > 0) || !(viewport.height > 0)) {
    throw new Error(`toViewportPoint needs a viewport with positive width and height, got ${JSON.stringify(viewport)}`);
  }
  const scaleX = rect.width > 0 ? viewport.width / rect.width : 1;
  const scaleY = rect.height > 0 ? viewport.height / rect.height : 1;
  return {
    x: (clientX - (Number.isFinite(rect.left) ? rect.left : 0)) * scaleX,
    y: (clientY - (Number.isFinite(rect.top) ? rect.top : 0)) * scaleY,
  };
}

/** Whether a point is inside a rectangle, edges included: a press on a control's own edge is a press on it. */
function contains(box, point) {
  return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
}

/** The first control whose drawn rectangle contains the point, or `null`. The order is the screen's own order. */
export function hitTest(controls, point) {
  if (!Array.isArray(controls)) throw new Error('hitTest needs the screen\'s controls');
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new Error(`hitTest needs a point with finite coordinates, got ${JSON.stringify(point)}`);
  }
  return controls.find((control) => control && control.rect && contains(control.rect, point)) ?? null;
}

/**
 * One listener on the page, and the press it turns into a command.
 *
 * `getControls()` and `getViewport()` are read on every press, so a redraw never has to re-register a handler: the
 * page replaces the drawing, and the listener reads the controls the new drawing carries. `dispatch(command)` is the
 * page's own step. With `enabled: false` **no listener is added at all** - that is what makes A3's switch a switch
 * rather than a flag a handler remembers to check.
 */
export function createInput({ target, getControls, getViewport, dispatch, enabled = true } = {}) {
  if (!target || typeof target.addEventListener !== 'function') throw new Error('createInput needs a target that takes listeners');
  if (typeof getControls !== 'function') throw new Error('createInput needs getControls');
  if (typeof getViewport !== 'function') throw new Error('createInput needs getViewport');
  if (typeof dispatch !== 'function') throw new Error('createInput needs a dispatch');

  /** The press: a point, a control, a command. A press that hits nothing does nothing, and says so. */
  function onPress(event) {
    const rect = typeof target.getBoundingClientRect === 'function' ? target.getBoundingClientRect() : null;
    const point = toViewportPoint({ clientX: event.clientX, clientY: event.clientY, rect, viewport: getViewport() });
    const control = hitTest(getControls(), point);
    if (!control) return null;
    dispatch(control.command);
    return control;
  }

  if (!enabled) return { detach() {}, press: onPress, enabled: false };
  target.addEventListener('pointerdown', onPress);
  return {
    press: onPress,
    enabled: true,
    detach() {
      if (typeof target.removeEventListener === 'function') target.removeEventListener('pointerdown', onPress);
    },
  };
}
