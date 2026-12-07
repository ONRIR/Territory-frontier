/**
 * The overlay as an SVG fragment (A1-A5, D-006).
 *
 * Takes the data `overlay.mjs` produced and writes it as elements: `<line>` for a border,
 * `<rect>`/`<text>` for a label, `<circle>` plus `<path>` for an icon. Fixed attribute order, every
 * number through T-002's `formatNumber`, so the same overlay is the same bytes. Nothing here is an
 * image, an embedded payload, a font file or a remote reference.
 *
 * The four surfaces are the chrome's, restated here rather than read from it: `src/render/` must
 * not reach into `src/ui/` (that is the layering D-006 keeps), and a test compares these constants
 * with `src/ui/draw.mjs`'s so the two cannot drift apart in silence.
 */

import { formatNumber } from './svg.mjs';

export const OVERLAY_PANEL = '#101a22';
export const OVERLAY_STROKE = '#2b3d4c';
export const OVERLAY_INK = '#e9f1f7';
export const OVERLAY_BORDER = '#0a0f14';
export const OVERLAY_FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** The backing disc's opacity and radius, and the mark's scale, both relative to the hex size. */
const DISC_OPACITY = 0.75;
const DISC_RADIUS = 0.62;
const MARK_SCALE = 1.1;

/** An upper bound on a character's advance, in ems, as `src/ui/draw.mjs` uses it. */
const OVERLAY_ADVANCE = 0.62;

const overlayEsc = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function overlayText(content, box, options = {}) {
  const size = options.size ?? 9;
  const fill = options.fill ?? OVERLAY_INK;
  const weight = options.weight ?? 600;
  const natural = String(content).length * size * OVERLAY_ADVANCE;
  const length = Math.min(box.w, Math.max(natural, size * 0.6));
  const baseline = box.y + (box.h + size * 0.7) / 2;
  const extra = options.attrs ? ` ${options.attrs}` : '';
  return `<text x="${formatNumber(box.x)}" y="${formatNumber(baseline)}" font-family="${overlayEsc(OVERLAY_FONT)}"`
    + ` font-size="${size}" font-weight="${weight}" fill="${overlayEsc(fill)}" textLength="${formatNumber(length)}"`
    + ` lengthAdjust="spacingAndGlyphs"${extra}>${overlayEsc(content)}</text>`;
}

function overlayRect(box, fill, options = {}) {
  const stroke = options.stroke ? ` stroke="${overlayEsc(options.stroke)}" stroke-width="${formatNumber(options.strokeWidth ?? 1)}"` : '';
  const opacity = options.opacity === undefined ? '' : ` fill-opacity="${formatNumber(options.opacity)}"`;
  const rx = options.rx === undefined ? '' : ` rx="${formatNumber(options.rx)}"`;
  const extra = options.attrs ? ` ${options.attrs}` : '';
  return `<rect x="${formatNumber(box.x)}" y="${formatNumber(box.y)}" width="${formatNumber(box.w)}" height="${formatNumber(box.h)}"`
    + ` fill="${overlayEsc(fill)}"${opacity}${stroke}${rx}${extra}/>`;
}

/** The three unit marks, each built from the icon's centre and its size, in our own path data. */
function markPath(kind, icon) {
  const { x, y, size } = icon;
  const at = (fx, fy) => `${formatNumber(x + size * fx)},${formatNumber(y + size * fy)}`;
  if (kind === 'land') {
    // A filled triangle standing on a base bar: an army in the field.
    return `M ${at(0, -0.42)} L ${at(-0.44, 0.16)} L ${at(0.44, 0.16)} Z`
      + ` M ${at(-0.5, 0.26)} L ${at(0.5, 0.26)} L ${at(0.5, 0.4)} L ${at(-0.5, 0.4)} Z`;
  }
  if (kind === 'sea') {
    // A hull with a sail.
    return `M ${at(-0.5, 0.06)} L ${at(0.5, 0.06)} L ${at(0.32, 0.42)} L ${at(-0.32, 0.42)} Z`
      + ` M ${at(0, -0.44)} L ${at(0, 0)} L ${at(-0.4, 0)} Z`;
  }
  if (kind === 'air') {
    // A swept wing pair.
    return `M ${at(0, -0.44)} L ${at(-0.5, 0.36)} L ${at(0, 0.12)} Z`
      + ` M ${at(0, -0.44)} L ${at(0.5, 0.36)} L ${at(0, 0.12)} Z`;
  }
  throw new Error(`no unit mark named ${kind}`);
}

function borderLayer(overlay) {
  // T-017a's D-001: one `<path>` per owner, its subpaths the closed rings of that owner's boundary. The
  // per-segment `<line>` border is gone: two descriptions of one edge is how a doubled border gets drawn, and
  // a line per edge leaves a gap at every vertex that a single path does not.
  const borders = overlay.borders || [];
  const out = ['<g data-overlay="borders">'];
  for (const border of borders) {
    out.push(`<path d="${border.d}" fill="none" stroke="${overlayEsc(OVERLAY_BORDER)}" stroke-width="1.6"`
      + ` stroke-linejoin="round" data-owner="${overlayEsc(border.owner)}" data-rings="${border.rings}"/>`);
  }
  // The band is one element that a frame rewrites, never a redraw of the whole picture: it carries the front's
  // decay and nothing else, and at rest it is zero-width and invisible (D-004, D-005).
  out.push('<path data-band="1" d="" fill="none" stroke="' + overlayEsc(OVERLAY_BORDER) + '" stroke-width="0"'
    + ' stroke-linejoin="round" opacity="0"/>');
  out.push('</g>');
  return out.join('\n');
}

function labelLayer(labels) {
  const out = ['<g data-overlay="labels">'];
  for (const label of labels) {
    const { box } = label;
    const half = box.h / 2;
    // The name has the full width of the box; the swatch shares the second line with the value.
    const nameBox = { x: box.x + 4, y: box.y + 2, w: Math.max(1, box.w - 8), h: half - 3 };
    const valueBox = { x: box.x + 18, y: box.y + half + 1, w: Math.max(1, box.w - 22), h: half - 3 };
    out.push(`<g data-nation="${overlayEsc(label.playerId)}" data-anchor="${overlayEsc(label.anchor)}">`);
    out.push(overlayRect(box, OVERLAY_PANEL, { opacity: 0.92, stroke: OVERLAY_STROKE, rx: 3 }));
    out.push(overlayRect(label.swatch, label.color, { rx: 1 }));
    out.push(overlayText(label.name, nameBox, { size: 9, weight: 600, attrs: 'data-part="name"' }));
    out.push(overlayText(label.text === undefined ? String(label.value) : label.text, valueBox, {
      size: 9, weight: 700, attrs: 'data-part="value"',
    }));
    out.push('</g>');
  }
  out.push('</g>');
  return out.join('\n');
}

function iconLayer(icons) {
  const out = ['<g data-overlay="icons">'];
  for (const icon of icons) {
    const radius = (icon.size / MARK_SCALE) * DISC_RADIUS;
    out.push(`<g data-icon="${overlayEsc(icon.kind)}" data-tile="${overlayEsc(icon.tile)}" data-owner="${overlayEsc(icon.playerId)}">`);
    out.push(`<circle cx="${formatNumber(icon.x)}" cy="${formatNumber(icon.y)}" r="${formatNumber(radius)}"`
      + ` fill="${overlayEsc(OVERLAY_BORDER)}" fill-opacity="${formatNumber(DISC_OPACITY)}"/>`);
    out.push(`<path d="${markPath(icon.kind, icon)}" fill="${overlayEsc(icon.color)}" fill-rule="evenodd"`
      + ` data-kind="${overlayEsc(icon.kind)}"/>`);
    out.push('</g>');
  }
  out.push('</g>');
  return out.join('\n');
}

/**
 * The overlay as one fragment, drawn inside the map's own `<svg>` after the tiles so it sits on the
 * map and moves with it. Borders first, then icons, then labels: the render showed an icon landing
 * on top of a label's swatch and hiding it, and a nation's name and size are the thing that must
 * never be covered. An icon under a label is still drawn; the label is simply read first.
 */
export function overlayToSvg(overlay, options = {}) {
  if (!overlay || !Array.isArray(overlay.segments)) throw new Error('overlayToSvg needs an overlay');
  const { viewport } = options;
  if (viewport && (!(viewport.width > 0) || !(viewport.height > 0))) {
    throw new Error(`overlayToSvg needs a viewport with positive width and height, got ${JSON.stringify(viewport)}`);
  }
  const labels = Array.isArray(overlay.labels) ? overlay.labels : [];
  const icons = Array.isArray(overlay.icons) ? overlay.icons : [];
  return [
    `<g data-overlay-root="1" data-segments="${overlay.segments.length}" data-borders="${(overlay.borders || []).length}" data-labels="${labels.length}" data-icons="${icons.length}">`,
    borderLayer(overlay),
    iconLayer(icons),
    labelLayer(labels),
    '</g>',
  ].join('\n');
}
