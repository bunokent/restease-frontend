/* eslint-disable react-refresh/only-export-components */
/**
 * Shared building blocks for the create and edit employee dialogs.
 *
 * Both dialogs validate through the API, show the message of each failing
 * field right under its input, and jump to the topmost failing field. Keeping
 * the pieces here means the two forms behave identically.
 */

/**
 * The validation message of a single field, shown right under its input.
 *
 * The slot always reserves its line, so revealing an error never pushes the
 * surrounding fields around and the form keeps its alignment.
 */
export const FieldError = ({ message }: { message?: string[] }) => (
  <p className="min-h-[1.125rem] text-xs leading-[1.125rem] break-words text-red-500">
    {message?.[0] ?? ""}
  </p>
)

export const sex_options = ["male", "female"]
export const civil_status_options = ["single", "married", "widowed", "separated"]
export const employment_status_options = ["active", "terminated", "resigned"]
export const highest_attainment_options = [
  "None",
  "Elementary",
  "High School",
  "Senior High School",
  "Vocational",
  "College",
  "Post Graduate",
]
export const license_status_options = ["Active", "Expired", "Renewed"]

/**
 * The fields of the form, in the order they appear on screen. The scroll
 * target is picked from this list so the form jumps to the topmost problem
 * instead of whichever field the server happened to mention first.
 */
const FIELD_ORDER = [
  "email",
  "f_name",
  "m_name",
  "l_name",
  "dob",
  "sex",
  "civil_status",
  "contact_number",
  "address",
  "employment_status",
]

const EDUCATION_FIELDS = [
  "highest_attainment",
  "degree_or_program",
  "field_of_study",
  "institution",
  "start_year",
  "end_year",
  "honors",
]
const CERTIFICATE_FIELDS = [
  "certificate_name",
  "issuing_organization",
  "date_issued",
  "expiry_date",
  "credential_id",
]
const LICENSE_FIELDS = [
  "license_name",
  "issuing_authority",
  "license_number",
  "status",
  "date_issued",
  "expiry_date",
]
const REFERRAL_FIELDS = [
  "type",
  "referred_employee_id",
  "referral_name",
  "referral_contact_number",
]

/**
 * The position of a field on the form — lower means higher up the page.
 */
export const fieldPosition = (key: string): number => {
  const plain = FIELD_ORDER.indexOf(key)

  if (plain !== -1) return plain

  // The educational background is a single, add-on block.
  if (key.startsWith("educational_background.")) {
    const field = key.slice("educational_background.".length)
    const fieldIndex = EDUCATION_FIELDS.indexOf(field)

    return 100 + (fieldIndex === -1 ? 9 : fieldIndex)
  }

  const match = key.match(
    /^(certificates|licenses|referrals)\.(\d+)\.(.+)$/
  )

  if (match) {
    const [, group, index, field] = match
    const fields =
      group === "certificates"
        ? CERTIFICATE_FIELDS
        : group === "licenses"
          ? LICENSE_FIELDS
          : REFERRAL_FIELDS
    const fieldIndex = fields.indexOf(field)
    const groupBase =
      group === "certificates" ? 200 : group === "licenses" ? 300 : 400

    return groupBase + Number(index) * 10 + (fieldIndex === -1 ? 9 : fieldIndex)
  }

  // Anything unmapped (e.g. the roles and permissions of the create dialog)
  // sits at the very bottom of the form.
  return 1000
}

/**
 * The topmost field that failed validation, if any.
 */
export const firstErrorField = (
  errors?: Record<string, string[]> | null
): string | null => {
  if (!errors) return null

  const keys = Object.keys(errors)

  if (keys.length === 0) return null

  return keys.reduce((top, key) =>
    fieldPosition(key) < fieldPosition(top) ? key : top
  )
}

/**
 * Bring the first offending field into view so the user does not have to hunt
 * for what failed. `root` scopes the lookup to the open dialog.
 */
export const scrollToFirstError = (
  errors?: Record<string, string[]> | null,
  root: HTMLElement | null = null
) => {
  const firstErrorKey = firstErrorField(errors)

  if (!firstErrorKey) return

  const scope = root ?? document
  const field = scope.querySelector<HTMLElement>(
    `[data-field="${firstErrorKey}"]`
  )

  if (!field) return

  field.scrollIntoView({ behavior: "smooth", block: "center" })

  const control = field.querySelector<HTMLElement>(
    "input, select, textarea, button"
  )

  control?.focus({ preventScroll: true })
}
