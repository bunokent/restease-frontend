import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"

interface ProfileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm break-words text-foreground">
        {value || "—"}
      </dd>
    </div>
  )
}

const humanize = (value?: string | null) =>
  value ? value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : ""

const formatDate = (value?: string | null) => {
  if (!value) return ""
  const date = new Date(value)
  if (isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

/**
 * Read-only profile summary for the signed-in client. The backend does not
 * expose a client self-update endpoint yet, so this focuses on showing the
 * details the client may want to confirm.
 */
export function ProfileDialog({ open, onOpenChange }: ProfileDialogProps) {
  const { user } = useAuth()
  const client = user?.client

  const fullName =
    client?.full_name ||
    [client?.f_name, client?.m_name, client?.l_name]
      .filter(Boolean)
      .join(" ") ||
    "—"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border/60 p-5 pr-12 text-left">
          <DialogTitle className="text-lg font-bold tracking-tight">
            Profile information
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Your personal details on record
          </DialogDescription>
        </DialogHeader>

        <div className="p-5">
          <div className="mb-5 flex items-center gap-3 rounded-xl bg-primary/5 p-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
              {(client?.f_name?.charAt(0) || "C").toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">
                {fullName}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user?.email || client?.email || "—"}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
            <Field label="First name" value={client?.f_name} />
            <Field label="Last name" value={client?.l_name} />
            <Field label="Middle name" value={client?.m_name} />
            <Field label="Sex" value={humanize(client?.sex)} />
            <Field label="Date of birth" value={formatDate(client?.dob)} />
            <Field
              label="Civil status"
              value={humanize(client?.civil_status)}
            />
            <Field label="Contact number" value={client?.contact_number} />
            <Field label="Account status" value={humanize(client?.status)} />
            <div className="col-span-2">
              <Field label="Address" value={client?.address} />
            </div>
          </dl>
        </div>

        <div className="border-t border-border/60 p-4 sm:p-5">
          <Button
            onClick={() => onOpenChange(false)}
            className="h-11 w-full rounded-xl"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
