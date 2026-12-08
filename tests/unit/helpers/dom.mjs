/**
 * The smallest page a press needs (T-017b's plan, step 0).
 *
 * Nothing in the tree could take a press before this: `tests/unit/front-loop.test.mjs` records listeners in a `Map`
 * and never calls them, and `tests/unit/viewport.test.mjs` emits a named event to a stub with no element geometry. So a
 * test that wanted to prove "a press applies the command the rectangle carries" had to call the handler itself, which
 * proves the handler works and not that anything reaches it.
 *
 * Two pieces, and neither knows anything about the screen:
 *
 * - `createListenerRegistry()` - a target that records handlers by event name and **dispatches** an event to every one
 *   registered for that name. The press is a dispatched `pointerdown`, so a test cannot pass by calling the handler the
 *   page would have called.
 * - `createWindowStub({ width, height, element })` - a window whose document element reports the viewport the screen is
 *   drawn at, and whose `getElementById` returns the element the page draws into, with that element's own box.
 *
 * The element's bounding rectangle is the viewport, because T-017's D-004 says the drawing carries the viewport's own
 * width and height and the page does not scale it - so a client position and a drawing coordinate are the same number,
 * and the test presses where the control is drawn.
 */

/** A target that records listeners and dispatches to them. */
export function createListenerRegistry() {
  const handlers = new Map();
  return {
    addEventListener(name, handler) {
      if (typeof handler !== 'function') throw new Error(`a listener for ${name} must be a function`);
      if (!handlers.has(name)) handlers.set(name, []);
      handlers.get(name).push(handler);
    },
    removeEventListener(name, handler) {
      const list = handlers.get(name) ?? [];
      const at = list.indexOf(handler);
      if (at >= 0) list.splice(at, 1);
    },
    /** Call every handler registered for `name`, and return how many there were. */
    dispatch(name, event = {}) {
      const list = [...(handlers.get(name) ?? [])];
      for (const handler of list) handler(event);
      return list.length;
    },
    listenerCount(name) {
      return (handlers.get(name) ?? []).length;
    },
  };
}

/**
 * The element the page draws into: a listener registry with a box, an `innerHTML` the drawing is written to, and the
 * `querySelector` the front band is looked up with (null here - the band is T-017a's, not this task's).
 */
export function createElementStub({
  rect = { left: 0, top: 0, width: 844, height: 390 }, innerHTML = '',
} = {}) {
  return {
    ...createListenerRegistry(),
    innerHTML,
    getBoundingClientRect: () => ({ ...rect }),
    querySelector: () => null,
  };
}

/** A window with a document that reports the viewport, and one element to draw into. */
export function createWindowStub({
  width = 844, height = 390, element = createElementStub({ rect: { left: 0, top: 0, width, height } }),
} = {}) {
  const listeners = createListenerRegistry();
  return {
    ...listeners,
    innerWidth: width,
    innerHeight: height,
    document: {
      documentElement: { clientWidth: width, clientHeight: height },
      getElementById: (id) => (id === 'map' ? element : null),
    },
    /** The element the page draws into, so a test can press on it. */
    element,
  };
}

/** A press at a point, in the shape the browser gives a `pointerdown` handler. */
export function pressAt(point) {
  return { clientX: point.x, clientY: point.y, pointerType: 'touch' };
}

/** The centre of a rectangle: where a press on a control lands. */
export function centreOf(rect) {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

/**
 * The text a named panel of a drawing carries, in drawing order (T-017b's O-10).
 *
 * The drawing is the page: a test that wants to know what the page says has to read it out of the SVG the page was
 * given, not out of the object the call returned. Each panel is its own `<g data-panel="...">`, which is how A4 finds
 * a box in the wrong panel, so the same marker finds the lines a panel carries.
 */
export function panelLines(html, panel) {
  const at = String(html).indexOf(`data-panel="${panel}"`);
  if (at < 0) return [];
  const open = html.lastIndexOf('<g', at);
  const close = html.indexOf('</g>', at);
  const body = html.slice(open, close < 0 ? undefined : close);
  return [...body.matchAll(/>([^<]*)<\/text>/g)].map((match) => match[1]);
}
