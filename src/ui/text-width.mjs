/**
 * How wide a line of text will be, and how much of it fits (T-017b round 5, Main's 03:54 decision).
 *
 * Why this exists: the toast band draws the refusal a press gets, and at 360x800 its detail box is 168 pixels wide at
 * size 8. Five of the engine's own refusal strings are wider than that - the widest, the settlement shortfall
 * `p1 cannot pay 3 more gold, 2 more food, 1 more wood`, measures 219.22 pixels - and the SVG does not clip, so an
 * overlong line draws straight out of the panel and over the minimap's edge. Main's decision: truncate at a word
 * boundary with an ellipsis, using a measured width model rather than a character count, and leave the full reason in
 * the engine and in the object `press` returns.
 *
 * The table below is not a guess. It is the advance width of every printable ASCII character, measured at 8 pixels by
 * the renderer that draws the page - Chrome's `canvas.measureText` - in the page's own font stack
 * (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`). Summing it reproduces Chrome's width for
 * whole strings to within 1.06 pixels over twelve measured strings, longest 125 characters; `FIT_MARGIN` below is that
 * error with room to spare, and `agents/muse/evidence/t017b-toast-fit.mjs` regenerates both the table and the check.
 *
 * Widths scale linearly with the font size, which is how `widthOf` serves any size from one table at 8.
 */

const BASE_SIZE = 8;

/** The advance width of each printable ASCII character at 8 pixels, in the page's own font stack. Measured, not assumed. */
export const ADVANCES = Object.freeze({
  '0': 5.09,
  '1': 5.09,
  '2': 5.09,
  '3': 5.09,
  '4': 5.09,
  '5': 5.09,
  '6': 5.09,
  '7': 5.09,
  '8': 5.09,
  '9': 5.09,
  ' ': 2.543,
  '!': 3.207,
  '"': 3.68,
  '#': 6.703,
  '$': 5.09,
  '%': 7.602,
  '&': 6.238,
  '\'': 2.199,
  '(': 3.121,
  ')': 3.121,
  '*': 4,
  '+': 6.703,
  ',': 2.543,
  '-': 2.887,
  '.': 2.543,
  '/': 2.695,
  ':': 2.695,
  ';': 2.695,
  '<': 6.703,
  '=': 6.703,
  '>': 6.703,
  '?': 4.246,
  '@': 8,
  'A': 5.473,
  'B': 5.488,
  'C': 5.586,
  'D': 6.16,
  'E': 5.055,
  'F': 4.602,
  'G': 6.199,
  'H': 6.016,
  'I': 2.359,
  'J': 2.359,
  'K': 5.246,
  'L': 4.457,
  'M': 6.902,
  'N': 5.984,
  'O': 6.297,
  'P': 4.824,
  'Q': 6.297,
  'R': 5.559,
  'S': 5.078,
  'T': 4.887,
  'U': 5.855,
  'V': 5.473,
  'W': 7.91,
  'X': 5.48,
  'Y': 4.887,
  'Z': 5.48,
  '[': 3.121,
  '\\': 2.695,
  ']': 3.121,
  '^': 6.703,
  '_': 4,
  '`': 4,
  'a': 4.902,
  'b': 5.078,
  'c': 4.398,
  'd': 5.078,
  'e': 4.922,
  'f': 2.816,
  'g': 5.078,
  'h': 5.07,
  'i': 2.223,
  'j': 2.223,
  'k': 4.633,
  'l': 2.223,
  'm': 7.793,
  'n': 5.07,
  'o': 4.895,
  'p': 5.078,
  'q': 5.078,
  'r': 3.289,
  's': 4.168,
  't': 3.137,
  'u': 5.07,
  'v': 4.734,
  'w': 6.543,
  'x': 4.734,
  'y': 4.734,
  'z': 4.199,
  '{': 5.09,
  '|': 2.695,
  '}': 5.09,
  '~': 6.703
});

/** Room kept clear at the end of a line: the model's own worst error (1.06px) with margin. */
export const FIT_MARGIN = 2;

/** The ellipsis. Three periods rather than U+2026, so every character of it is in the measured table. */
export const ELLIPSIS = '...';

/** The widest advance in the table, used for a character the table does not carry. */
const WIDEST = Math.max(...Object.values(ADVANCES));

/**
 * The drawn width of `text` at `size`, in the page's own font stack.
 *
 * Additive: no kerning. Measured against Chrome over twelve strings, the worst error is 1.06 pixels, which `FIT_MARGIN`
 * covers. Pure, so a test can call it with no browser.
 */
export function widthOf(text, size = BASE_SIZE) {
  const string = String(text ?? '');
  if (!Number.isFinite(size) || size <= 0) throw new Error(`widthOf needs a positive size, got ${size}`);
  let total = 0;
  for (const character of string) {
    const advance = Object.prototype.hasOwnProperty.call(ADVANCES, character) ? ADVANCES[character] : WIDEST;
    total += advance;
  }
  return (total * size) / BASE_SIZE;
}

/**
 * `text` if it fits `width`, otherwise the longest word boundary that fits with the ellipsis, and never a cut mid-word.
 *
 * A string that already fits is returned **identical**, not rebuilt, so a drawing that was correct before this exists
 * is byte-for-byte what it was: the toast's own `TURN 12` and `3 NATIONS IN PLAY` are untouched, and so is A3's golden.
 */
export function fitText(text, { width, size = BASE_SIZE, margin = FIT_MARGIN } = {}) {
  const string = String(text ?? '');
  if (!Number.isFinite(width) || width <= 0) throw new Error(`fitText needs a positive width, got ${width}`);
  const room = width - margin;
  if (widthOf(string, size) <= room) return string;
  const withEllipsis = (candidate) => `${candidate.trimEnd()}${ELLIPSIS}`;
  // The last space that still leaves the ellipsis inside the box. Cutting on a space is the point: a refusal that reads
  // "1 more..." is legible and one that reads "1 more fo..." is not, and Main asked for the former by name.
  for (let at = string.length - 1; at > 0; at -= 1) {
    if (string[at] !== ' ') continue;
    const candidate = withEllipsis(string.slice(0, at));
    if (widthOf(candidate, size) <= room) return candidate;
  }
  // No space fits: cut by characters rather than draw nothing. Only reachable for a single long word, which the engine's
  // own reasons do not contain.
  for (let at = string.length - 1; at > 0; at -= 1) {
    const candidate = withEllipsis(string.slice(0, at));
    if (widthOf(candidate, size) <= room) return candidate;
  }
  return ELLIPSIS;
}
