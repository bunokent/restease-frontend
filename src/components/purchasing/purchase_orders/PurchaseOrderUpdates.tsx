import { useState } from "react"
import { ChevronDown, ChevronUp, PencilLine } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import type {
  PurchaseOrderUpdate as PurchaseOrderUpdateEntry,
  PurchaseOrderUpdateAction,
  PurchaseOrderUpdateChange,
} from "@/types/purchasing.type"

interface ActionMeta {
  label: string
  description: string
  icon: LucideIcon
  className: string
}

const ACTION_META: Record<PurchaseOrderUpdateAction, ActionMeta> = {
  updated: {
    label: "Purchase order updated",
    description: "The order details were changed during review.",
    icon: PencilLine,
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
}

interface Props {
  updates?: PurchaseOrderUpdateEntry[]
  className?: string
}

function formatDateTime(value?: string | null): string {
  if (!value) return "—"

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return date.toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function employeeName(employee?: { f_name?: string; l_name?: string } | null) {
  if (!employee?.f_name && !employee?.l_name) return "—"

  return `${employee.f_name ?? ""} ${employee.l_name ?? ""}`.trim()
}

/** Status changes are not part of the PO updates trail. */
function isStatusField(field: string): boolean {
  return field === "status" || field.endsWith(".status")
}

/**
 * Data changes made to a purchase order after it was submitted for review.
 */
export default function PurchaseOrderUpdates({ updates, className }: Props) {
  const trail = (updates ?? [])
    .map((entry) => ({
      ...entry,
      changes: entry.changes.filter((change) => !isStatusField(change.field)),
    }))
    .filter((entry) => entry.action === "updated" && entry.changes.length > 0)
  const [open, setOpen] = useState(trail.length <= 3)

  if (trail.length === 0) {
    return null
  }

  // Newest first — the latest update is the one both sides look for.
  const entries = [...trail].reverse()

  return (
    <div className={cn("mt-5", className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="mb-2 flex w-full items-center justify-between gap-2 text-left"
      >
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Updates
          <span className="ml-1.5 text-muted-foreground/70">
            ({trail.length})
          </span>
        </h3>
        {open ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>

      {open && (
        <ol className="space-y-2">
          {entries.map((entry) => (
            <UpdateEntry key={entry.id} entry={entry} />
          ))}
        </ol>
      )}
    </div>
  )
}

function UpdateEntry({ entry }: { entry: PurchaseOrderUpdateEntry }) {
  const meta = ACTION_META[entry.action] ?? ACTION_META.updated
  const Icon = meta.icon

  return (
    <li className="rounded-xl border border-border/60 bg-card p-3">
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border",
            meta.className
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <p className="text-sm font-semibold leading-tight">{meta.label}</p>
            <p className="text-[11px] text-muted-foreground">
              {formatDateTime(entry.created_at)}
            </p>
          </div>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {employeeName(entry.edited_by)} · {meta.description}
          </p>

          <ul className="mt-1.5 space-y-1.5">
            {entry.changes.map((change) => (
              <ChangeRow key={`${entry.id}-${change.field}`} change={change} />
            ))}
          </ul>
        </div>
      </div>
    </li>
  )
}

function ChangeRow({ change }: { change: PurchaseOrderUpdateChange }) {
  return (
    <li className="text-xs">
      <span className="text-muted-foreground">{change.label}</span>
      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
        {change.from && (
          <span className="text-muted-foreground line-through decoration-muted-foreground/50">
            {change.from}
          </span>
        )}
        {change.from && change.to && (
          <span className="text-muted-foreground">→</span>
        )}
        <span className="font-medium">{change.to ?? "—"}</span>
      </div>
    </li>
  )
}
