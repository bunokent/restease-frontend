import { addDays, format, parseISO, startOfWeek } from "date-fns"

// Weeks run Saturday → Friday.
export const WEEK_STARTS_ON = 6

/** Saturday of the week containing `date`, as `yyyy-MM-dd`. */
export const getWeekStart = (date: Date): string =>
  format(startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON }), "yyyy-MM-dd")

/** Friday of the week starting at `weekStart` (inclusive 7-day span). */
export const getWeekEnd = (weekStart: string): string =>
  format(addDays(parseISO(weekStart), 6), "yyyy-MM-dd")

/** e.g. "Oct 5 - Oct 11, 2026" */
export const formatWeekRange = (weekStart: string): string => {
  const start = parseISO(weekStart)
  const end = addDays(start, 6)

  return `${format(start, "MMM d")} - ${format(end, "MMM d, yyyy")}`
}
