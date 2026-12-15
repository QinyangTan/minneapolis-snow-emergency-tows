// Keep zero, positive traces, negative differences and missing values distinct.
const formats = new Map();
export function displayNumber(value, digits = 2, smallDigits = 4) {
  if (value == null || !Number.isFinite(value)) return 'Not available';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  const places = abs < 0.1 ? Math.max(digits, smallDigits) : digits;
  if (abs < 10 ** -places) return value.toExponential(2);
  if (!formats.has(places)) {
    formats.set(places, new Intl.NumberFormat('en-US', { maximumFractionDigits: places }));
  }
  return formats.get(places).format(value);
}

export function signedPoints(value) {
  if (!Number.isFinite(value)) return 'Not available';
  return (value < 0 ? '−' : value > 0 ? '+' : '') + displayNumber(Math.abs(value), 1, 3);
}
