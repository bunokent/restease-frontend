/** Philippine mobile number helpers shared by the pre-registration forms. */

/**
 * Strip common separators and store one canonical `09XXXXXXXXX` format, even
 * when the applicant types `+639XXXXXXXXX` or `639XXXXXXXXX`.
 */
export function normalizeContactNumber(value: string): string {
  const digits = value.replace(/[\s\-()]/g, "")
  const mobile = /^(?:\+?63|0)?(9\d{9})$/.exec(digits)

  return mobile ? `0${mobile[1]}` : digits
}

/** Accepts 11-digit PH mobile numbers in local or international format. */
export function isValidContactNumber(value: string): boolean {
  return /^09\d{9}$/.test(normalizeContactNumber(value))
}

export const CONTACT_NUMBER_HINT = "11-digit Philippine mobile number (e.g. 09171234567)"
export const CONTACT_NUMBER_ERROR = "Enter a valid 11-digit mobile number (e.g. 09171234567)."
