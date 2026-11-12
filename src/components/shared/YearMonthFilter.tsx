import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

/** "All" sentinel shared by the year and month selects. */
export const YEAR_MONTH_ALL = "all"

const MONTHS: { value: string; label: string }[] = [
  { value: "january", label: "January" },
  { value: "february", label: "February" },
  { value: "march", label: "March" },
  { value: "april", label: "April" },
  { value: "may", label: "May" },
  { value: "june", label: "June" },
  { value: "july", label: "July" },
  { value: "august", label: "August" },
  { value: "september", label: "September" },
  { value: "october", label: "October" },
  { value: "november", label: "November" },
  { value: "december", label: "December" },
]

/** The current year and the four before it. */
function yearOptions(): number[] {
  const current = new Date().getFullYear()
  return [current, current - 1, current - 2, current - 3, current - 4]
}

interface YearMonthFilterProps {
  /** Currently selected year (a year string, or "all"). */
  year: string
  /** Currently selected month (a lowercase month name, or "all"). */
  month: string
  onYearChange: (year: string) => void
  onMonthChange: (month: string) => void
  className?: string
  yearLabel?: string
  monthLabel?: string
}

/**
 * A labelled year + month filter pair. Both default to "All" so a fresh list is
 * unfiltered.
 */
export function YearMonthFilter({
  year,
  month,
  onYearChange,
  onMonthChange,
  className,
  yearLabel = "Year",
  monthLabel = "Month",
}: YearMonthFilterProps) {
  return (
    <div className={cn("flex flex-wrap items-end gap-3", className)}>
      <div className="space-y-1.5">
        <Label className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
          {yearLabel}
        </Label>
        <Select value={year} onValueChange={onYearChange}>
          <SelectTrigger className="h-9 w-[130px] cursor-pointer">
            <SelectValue placeholder="All Years" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={YEAR_MONTH_ALL}>All Years</SelectItem>
            {yearOptions().map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
          {monthLabel}
        </Label>
        <Select value={month} onValueChange={onMonthChange}>
          <SelectTrigger className="h-9 w-[145px] cursor-pointer capitalize">
            <SelectValue placeholder="All Months" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={YEAR_MONTH_ALL}>All Months</SelectItem>
            {MONTHS.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                className="capitalize"
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

export default YearMonthFilter
