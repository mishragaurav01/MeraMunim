const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/**
 * Formats a whole-rupee integer with the ₹ prefix and Indian comma grouping.
 * Examples: 500 -> ₹500, 125000 -> ₹1,25,000, -500 -> -₹500
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded < 0) {
    return `-₹${inrFormatter.format(Math.abs(rounded))}`;
  }
  return `₹${inrFormatter.format(rounded)}`;
}

/**
 * Formats an integer input string for display with Indian commas while typing.
 */
export function formatRupeeInput(rawDigits: string): string {
  const digits = rawDigits.replace(/\D/g, '');
  if (!digits) return '';
  return inrFormatter.format(Number(digits));
}

/**
 * Parses a formatted or raw whole-rupee string into a non-negative integer.
 */
export function parseRupeeInput(value: string): number {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 0;
  return Number.parseInt(digits, 10);
}
