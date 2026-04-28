/**
 * Formats a number as a percentage with 1 decimal place.
 * @example formatPct(75.456) => "75.5%"
 */
export function formatPct(value: number): string {
  return `${value.toFixed(1)}%`;
}

/**
 * Formats a number as USD currency with 2 decimal places.
 * @example formatUSD(1234.5) => "$1,234.50"
 */
export function formatUSD(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Formats a number with comma separators.
 * @example formatNumber(12345) => "12,345"
 */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

/**
 * Abbreviates large numbers: 1.2M, 340K, etc.
 * Per dashboard conventions, large values should use abbreviations.
 * @example formatAbbrev(1234567) => "$1.2M"
 * @example formatAbbrev(340000) => "$340K"
 */
export function formatUSDShort(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}K`;
  }
  return `$${value.toFixed(0)}`;
}

/**
 * Abbreviates large counts: 1.2M, 340K, etc.
 * @example formatCountShort(340000) => "340K"
 */
export function formatCountShort(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `${(value / 1_000).toFixed(0)}K`;
  }
  return String(Math.round(value));
}
