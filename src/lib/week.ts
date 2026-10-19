import { addDays, format, parseISO, startOfWeek } from "date-fns"

// Weeks run Saturday → Friday.
export const WEEK_STARTS_ON = 6

/** Saturday of the week containing `date`, as `yyyy-MM-dd`. */
export const getWeekStart = (date: Date): string =>
  format(startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON }), "yyyy-MM-dd")

/** Friday of the week starting at `weekStart` (inclusive 7-day span). */
export const getWeekEnd = (weekStart: string): string =>
  format(addDays(parseISO(weekStart), 6), "yyyy-MM-dd")

/** The day after `date`, as `yyyy-MM-dd`. */
export const getNextDay = (date: string): string =>
  format(addDays(parseISO(date), 1), "yyyy-MM-dd")

/** e.g. "Oct 5 - Oct 11, 2026" from an explicit period start and end date. */
export const formatPeriodRange = (start: string, end: string): string =>
  `${format(parseISO(start), "MMM d")} - ${format(parseISO(end), "MMM d, yyyy")}`
