/**
 * Money values from the API are inconsistent: several resources use
 * `number_format()` and therefore send strings like "12,500.00", while other
 * endpoints send real numbers. `Number("12,500.00")` is NaN, so every display
 * or aggregation of money should go through these helpers.
 */

/** Parse a number or a formatted money string ("12,500.00", "₱12,500.00"). */
export function toNumber(value: unknown): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0
  }

  if (typeof value === "string") {
    // Keep digits, decimal point and sign; drop currency symbols/separators.
    const parsed = Number.parseFloat(value.replace(/[^0-9.-]/g, ""))
    return Number.isFinite(parsed) ? parsed : 0
  }

  return 0
}

/**
 * Format a money value with thousands separators.
 *
 * Pass `fractionDigits` to force a fixed number of decimals (e.g. invoices,
 * which should always show centavos).
 */
export function formatMoney(value: unknown, fractionDigits?: number): string {
  const amount = toNumber(value)

  if (fractionDigits !== undefined) {
    return amount.toLocaleString(undefined, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    })
  }

  return amount.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

/** `formatMoney` prefixed with the peso sign. */
export function formatPeso(value: unknown, fractionDigits?: number): string {
  return `₱${formatMoney(value, fractionDigits)}`
}
