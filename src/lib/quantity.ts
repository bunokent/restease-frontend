/**
 * Mirrors the backend `App\Actions\ValidateQuantity` action.
 *
 * Units counted in whole numbers cannot be ordered/entered in fractions; every
 * other unit may be fractional. Keep this list in sync with the backend action.
 */
export const DISCRETE_UNITS = [
  "piece",
  "box",
  "pack",
  "set",
  "roll",
  "sheet",
  "bundle",
] as const

export function isDiscreteUnit(unit?: string | null): boolean {
  return DISCRETE_UNITS.includes(
    (unit ?? "").trim().toLowerCase() as (typeof DISCRETE_UNITS)[number]
  )
}

/**
 * Returns a message when a whole-number unit was given a fractional quantity,
 * otherwise null. `verb` matches the backend wording (e.g. "ordered").
 */
export function quantityError(
  unit: string | null | undefined,
  quantity: number,
  verb = "ordered"
): string | null {
  if (!isDiscreteUnit(unit) || !Number.isFinite(quantity) || quantity <= 0) {
    return null
  }

  if (Number.isInteger(quantity)) {
    return null
  }

  return `Items measured in ${(unit ?? "").trim().toLowerCase()} must be ${verb} in whole quantities.`
}
