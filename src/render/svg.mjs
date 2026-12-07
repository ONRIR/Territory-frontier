/**
 * The draw list as a string (A9, A10).
 *
 * Fixed attribute order, every number to two decimals, `-0` written as `0`, one polygon per
 * shape in the order the scene already sorted. Nothing here reads a clock, a locale or a random
 * number, so the same scene is the same string.
 */

/** Two decimals, with `-0` and `-0.00` written as `0.00`. */
export function formatNumber(value) {
  if (!Number.isFinite(value)) throw new Error(`a coordinate must be finite, got ${value}`);
  const rounded = Math.round(value * 100) / 100;
  return (rounded === 0 ? 0 : rounded).toFixed(2);
}

const escapeAttribute = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/**
 * The whole SVG document for a scene. `data-tile` is `q,r`, so every element names its tile.
 */
export function toSvg(scene) {
  if (!scene || !Array.isArray(scene.shapes)) throw new Error('toSvg needs a scene with shapes');
  const { viewport, background, shapes } = scene;
  const w = formatNumber(viewport.width);
  const h = formatNumber(viewport.height);
  const lines = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" data-shapes="${shapes.length}">`,
    `<rect x="0.00" y="0.00" width="${w}" height="${h}" fill="${escapeAttribute(background)}"/>`,
  ];
  for (const shape of shapes) {
    const points = shape.points.map(([x, y]) => `${formatNumber(x)},${formatNumber(y)}`).join(' ');
    lines.push(
      `<polygon points="${points}" fill="${escapeAttribute(shape.fill)}" ${shape.stroke ? ` stroke="${escapeAttribute(shape.stroke)}" stroke-width="${formatNumber(shape.strokeWidth ?? 0.75)}" stroke-linejoin="round"` : ''}`
      + ` data-tile="${escapeAttribute(`${shape.tile.q},${shape.tile.r}`)}" data-terrain="${escapeAttribute(shape.terrain)}"`
      + ` data-owner="${escapeAttribute(shape.owner === null || shape.owner === undefined ? '' : shape.owner)}"/>`,
    );
  }
  lines.push('</svg>');
  return `${lines.join('\n')}\n`;
}
