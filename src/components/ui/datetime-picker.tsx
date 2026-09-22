"use client"

import * as React from "react"
import { format } from "date-fns"
import { ChevronDownIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface DateTimePickerProps {
  /** Combined ISO 8601 string, e.g. "2025-01-15T10:30:00.000Z" */
  value?: string
  /** Fires with a single combined ISO string whenever date or time changes */
  onChange?: (iso: string) => void
  id?: string
  className?: string
  disabled?: boolean
  invalid?: boolean
}

export function DateTimePicker({
  value,
  onChange,
  id = "datetime",
  className,
  disabled,
  invalid,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false)

  const parsed = value ? new Date(value) : undefined
  const date = parsed && !Number.isNaN(parsed.getTime()) ? parsed : undefined
  // HH:mm only — no seconds
  const time = date ? format(date, "HH:mm") : ""

  const emit = (nextDate: Date | undefined, nextTime: string) => {
    if (!nextDate) return
    const t = nextTime || "00:00"
    const [h = "0", m = "0"] = t.split(":")
    const combined = new Date(nextDate)
    // Seconds always reset to 0
    combined.setHours(Number(h), Number(m), 0, 0)
    onChange?.(combined.toISOString())
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              id={`${id}-date`}
              disabled={disabled}
              aria-invalid={invalid}
              className={cn(
                "min-w-0 flex-1 justify-between gap-2 pr-2 font-normal",
                !date && "text-muted-foreground",
                invalid &&
                  "border-destructive focus-visible:ring-destructive/30"
              )}
            >
              <span className="truncate">
                {date ? format(date, "PPP") : "Select date"}
              </span>
              <ChevronDownIcon className="h-4 w-4 shrink-0 opacity-60" />
            </Button>
          }
        />
        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            captionLayout="dropdown"
            defaultMonth={date}
            onSelect={(d) => {
              emit(d, time || "00:00")
              setOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>

      <Input
        type="time"
        id={`${id}-time`}
        step="60"
        value={time}
        disabled={disabled || !date}
        aria-invalid={invalid}
        onChange={(e) => emit(date, e.target.value)}
        className={cn(
          "w-32 shrink-0 appearance-none bg-background px-3 tabular-nums",
          "[&::-webkit-calendar-picker-indicator]:hidden",
          "[&::-webkit-calendar-picker-indicator]:appearance-none",
          "[&::-webkit-inner-spin-button]:appearance-none",
          "[&::-webkit-outer-spin-button]:appearance-none",
          "[-moz-appearance:textfield]",
          "[&::-webkit-datetime-edit-ampm-field]:ml-1",
          "[&::-webkit-datetime-edit-ampm-field]:pr-1",
          invalid && "border-destructive focus-visible:ring-destructive/30"
        )}
      />
    </div>
  )
}
