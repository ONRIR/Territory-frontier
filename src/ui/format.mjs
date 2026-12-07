/**
 * The strings a panel shows (A4, A7).
 *
 * D-007 in one place: below a thousand, the integer; from a thousand, K, M or B with one decimal
 * at most, and the value rounded to three significant digits *before* the suffix is chosen, so
 * 999950 is `1M` and not `1000K`. A delta always carries the sign of its direction and a zero
 * carries none: `+0` and `-0` both say something untrue about a resource that is not moving.
 *
 * Pure integer arithmetic and `toFixed`, so the same number is the same string on every machine
 * and A7's byte-identity does not depend on a locale.
 */

const UNITS = Object.freeze([[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]);

function unitFor(abs) {
  for (const [scale, suffix] of UNITS) if (abs >= scale) return [scale, suffix];
  return [1, ''];
}

/** A value as a panel shows it: `842`, `1.2K`, `12K`, `3.4M`, `1.1B`. */
export function formatValue(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`formatValue needs a finite number, got ${value}`);
  }
  const n = Math.trunc(value);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs < 1000) return `${sign}${abs}`;
  const digits = Math.floor(Math.log10(abs)) + 1;
  const factor = 10 ** Math.max(0, digits - 3);
  const rounded = Math.round(abs / factor) * factor;
  const [scale, suffix] = unitFor(rounded);
  const scaled = rounded / scale;
  const body = Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(1);
  return `${sign}${body}${suffix}`;
}

/** A delta with the sign of its direction, and no sign at all for zero. */
export function signed(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`signed needs a finite number, got ${value}`);
  }
  const n = Math.trunc(value);
  if (n === 0) return '0';
  return n > 0 ? `+${formatValue(n)}` : formatValue(n);
}

/** The strip's deltas. Named separately so a caller cannot format a delta as a value by accident. */
export function formatDelta(value) {
  return signed(value);
}
