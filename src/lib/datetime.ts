/**
 * Helpers for the native browser date/time inputs, so we don't rely on a custom
 * picker component.
 *
 * The API stores timestamps as wall-clock time in the app timezone
 * (Asia/Manila) and serializes them as UTC. These helpers only bridge the
 * server's ISO/UTC value to the *local* value a native input shows — the value
 * the user picks is sent back verbatim (the backend interprets it in the app
 * timezone), so a selection round-trips unchanged.
 */

const pad = (value: number) => String(value).padStart(2, "0")

/**
 * An ISO (or "Y-m-d H:i:s") string → the local value a
 * `<input type="datetime-local">` expects (`YYYY-MM-DDTHH:mm`).
 */
export function toLocalDateTimeInput(value?: string | null): string {
  if (!value) return ""

  const date = new Date(value.replace(" ", "T"))
  if (Number.isNaN(date.getTime())) return ""

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** The current local time as a native `datetime-local` value. */
export function nowLocalDateTimeInput(): string {
  return toLocalDateTimeInput(new Date().toISOString())
}

/** Whether a native `datetime-local` value is later than now. */
export function isFutureDateTimeInput(value?: string | null): boolean {
  if (!value) return false

  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.getTime() > Date.now()
}

/**
 * An ISO (or "Y-m-d H:i:s") string → the value a `<input type="date">`
 * expects (`YYYY-MM-DD`, local).
 */
export function toLocalDateInput(value?: string | null): string {
  if (!value) return ""

  const date = new Date(value.replace(" ", "T"))
  if (Number.isNaN(date.getTime())) return ""

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`
}
