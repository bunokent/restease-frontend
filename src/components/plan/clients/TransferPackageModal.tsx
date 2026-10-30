import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  FileDown,
  Loader2,
  Package as PackageIcon,
  User,
  Heart,
  AlertTriangle,
  Signature,
  CheckCircle2,
  CheckCheck,
  Lock,
} from "lucide-react"
import { toast } from "sonner"
import type { Client, ClientPackage, TransferPackagePayload } from "@/types/plan.type"
import { cn } from "@/lib/utils"
import { formatPersonName } from "@/lib/string_helpers"

interface Props {
  open: boolean
  onClose: () => void
  client: Client | null
  clientPackage: ClientPackage | null
  onDownload: (clientPackage: ClientPackage) => Promise<void> | void
  onConfirm: (
    clientPackage: ClientPackage,
    payload: TransferPackagePayload
  ) => Promise<void> | void
  submitting?: boolean
}

const MONTHS: Record<string, string> = {
  january: "01", february: "02", march: "03", april: "04",
  may: "05", june: "06", july: "07", august: "08",
  september: "09", october: "10", november: "11", december: "12",
  jan: "01", feb: "02", mar: "03", apr: "04",
  jun: "06", jul: "07", aug: "08", sep: "09", sept: "09",
  oct: "10", nov: "11", dec: "12",
}


const CONFIRM_WORD = "CONFIRM"

/** Parse "Last, First Middle" into parts. */
// const splitBeneficiaryName = (raw: string) => {
//   const parts = raw.split(",").map((s) => s.trim())
//   const l_name = parts[0] ?? ""
//   const rest = (parts[1] ?? "").split(/\s+/).filter(Boolean)
//   const f_name = rest.shift() ?? ""
//   const m_name = rest.join(" ") || ""
//   return { f_name, l_name, m_name }
// }

const splitBeneficiaryName = (raw: string) => {
        const [l_name = "", f_name = "", m_name = ""] = raw
            .split(",")
            .map((s) => s.trim())

        return { f_name, l_name, m_name: m_name || "" }
    }

interface NewClientForm {
  f_name: string
  l_name: string
  m_name: string
  sex: "male" | "female"
  dob: string
  address: string
  contact_number: string
  email: string
  civil_status: "single" | "married" | "widowed"
}

const EMPTY_FORM: NewClientForm = {
  f_name: "",
  l_name: "",
  m_name: "",
  sex: "male",
  dob: "",
  address: "",
  contact_number: "",
  email: "",
  civil_status: "single",
}

const TransferPackageModal = ({
  open,
  onClose,
  client,
  clientPackage,
  onDownload,
  onConfirm,
  submitting = false,
}: Props) => {
  const [downloading, setDownloading] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [confirmText, setConfirmText] = useState("")
  const [form, setForm] = useState<NewClientForm>(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const detail = clientPackage?.details?.[0]
  const beneficiary = detail?.beneficiary
  const isDeceased = client?.status === "deceased"

  /* Reset + prefill on open */
  useEffect(() => {
    if (!open) return

    setConfirmText("")
    setDownloading(false)
    setConfirming(false)
    setFormErrors({})

    if (beneficiary) {
      const { f_name, l_name, m_name } = splitBeneficiaryName(beneficiary.name)
      setForm({
        f_name,
        l_name,
        m_name,
        sex: "male", // admin must pick — no source in beneficiary
        dob: toDateInputValue(beneficiary.beneficiary_birthdate),
        address: "",
        contact_number: "",
        email: "",
        civil_status: "single",
      })
    } else {
      setForm(EMPTY_FORM)
    }
  }, [open, clientPackage?.id, beneficiary])

  if (!client || !clientPackage) return null

  const clientName = formatPersonName(client) || "Client"
  const packageName = clientPackage.service_package?.name || "Package"

  const isConfirmed = confirmText.trim().toUpperCase() === CONFIRM_WORD
  const busy = submitting || downloading || confirming
  const canComplete = Boolean(beneficiary)

  /* ---------- Form helpers ---------- */
  const setField = <K extends keyof NewClientForm>(
    key: K,
    value: NewClientForm[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setFormErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const validate = (): boolean => {
    const errors: Record<string, string> = {}
    if (!form.f_name.trim()) errors.f_name = "First name is required"
    if (!form.l_name.trim()) errors.l_name = "Last name is required"
    if (!form.dob) errors.dob = "Date of birth is required"
    if (!form.address.trim()) errors.address = "Address is required"
    if (!form.contact_number.trim())
      errors.contact_number = "Contact number is required"
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email))
      errors.email = "Invalid email address"
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  /* ---------- Download ---------- */
  const handleDownload = async () => {
    try {
      setDownloading(true)
      await onDownload(clientPackage)
      toast.success("Transfer form downloaded", {
        description: "Print it, get the signatures, then confirm below.",
      })
    } catch (error) {
      console.error(error)
    } finally {
      setDownloading(false)
    }
  }

  /* ---------- Confirm ---------- */
  const handleConfirm = async () => {
    if (!canComplete) {
      toast.error("Add a beneficiary to this package first")
      return
    }
    if (!isConfirmed) {
      toast.error(`Type "${CONFIRM_WORD}" to proceed`)
      return
    }
    if (!validate()) {
      toast.error("Please fill in the new plan holder's details")
      return
    }

    const payload: TransferPackagePayload = {
      beneficiary_id: beneficiary!.id,
      new_client: {
        f_name: form.f_name.trim(),
        l_name: form.l_name.trim(),
        m_name: form.m_name.trim() || null,
        sex: form.sex,
        dob: form.dob,
        address: form.address.trim(),
        contact_number: form.contact_number.trim(),
        email: form.email.trim() || null,
        civil_status: form.civil_status,
      },
    }

    try {
      setConfirming(true)
      await onConfirm(clientPackage, payload)
      toast.success("Package transferred successfully")
      setConfirmText("")
      onClose()
    } catch (error) {
      console.error(error)
    } finally {
      setConfirming(false)
    }
  }

  const handleClose = () => {
    if (busy) return
    setConfirmText("")
    onClose()
  }

  const toDateInputValue = (value?: string | null): string => {
  if (!value) return ""

  const trimmed = value.trim()

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed

  // ISO with time — take the date portion
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) return trimmed.slice(0, 10)

  // MM/DD/YYYY or M/D/YYYY
  const slash = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (slash) {
    const [, m, d, y] = slash
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`
  }

  // "Month D, YYYY" — the case we just hit
  const monthDayYear = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/)
  if (monthDayYear) {
    const [, monthName, day, year] = monthDayYear
    const month = MONTHS[monthName.toLowerCase()]
    if (month) return `${year}-${month}-${day.padStart(2, "0")}`
  }

  // "D Month YYYY" (e.g. "17 May 2018")
  const dayMonthYear = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/)
  if (dayMonthYear) {
    const [, day, monthName, year] = dayMonthYear
    const month = MONTHS[monthName.toLowerCase()]
    if (month) return `${year}-${month}-${day.padStart(2, "0")}`
  }

  // Fallback: let JS Date try
  const parsed = new Date(trimmed)
  if (isNaN(parsed.getTime())) return ""
  const yyyy = parsed.getFullYear()
  const mm = String(parsed.getMonth() + 1).padStart(2, "0")
  const dd = String(parsed.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) handleClose()
      }}
    >
      <DialogContent className="max-w-2xl! max-h-[90vh]! flex flex-col p-0">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <Signature className="h-4 w-4" />
            Transfer Package
          </DialogTitle>
          <DialogDescription>
            Download the transfer form, have the required parties sign it,
            then confirm to complete the transfer.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 px-6 py-4">
          {/* ---------- Package summary ---------- */}
          <div className="rounded-lg border bg-muted/20 p-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <PackageIcon className="h-4 w-4 text-muted-foreground" />
              {packageName}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="text-muted-foreground">Quantity</p>
                <p className="font-medium">{clientPackage.quantity}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <Badge variant="outline" className="text-xs capitalize">
                  {clientPackage.status?.replace(/_/g, " ") || "—"}
                </Badge>
              </div>
            </div>
          </div>

          {/* ---------- No beneficiary notice ---------- */}
          {!beneficiary && (
            <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div className="space-y-1">
                <p className="font-medium">No beneficiary on file</p>
                <p className="text-destructive/80">
                  This package has no beneficiary assigned. Add one before
                  completing the transfer.
                </p>
              </div>
            </div>
          )}

          <Separator />

          {/* ---------- Parties ---------- */}
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Parties involved
            </p>

            <PartyRow
              icon={<User className="h-3.5 w-3.5" />}
              role="Plan Holder"
              name={clientName}
              status={isDeceased ? "Deceased" : "Signs form"}
              tone={isDeceased ? "muted" : "default"}
            />

            <PartyRow
              icon={<Heart className="h-3.5 w-3.5" />}
              role="Beneficiary"
              name={beneficiary?.name || "No beneficiary on file"}
              status={beneficiary ? "Signs form" : "Missing"}
              tone={beneficiary ? "default" : "warning"}
            />
          </div>

          {/* ---------- Notice ---------- */}
          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs leading-relaxed text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {isDeceased
                ? "The plan holder is deceased. Only the beneficiary needs to sign the transfer form."
                : "The plan holder is still active. Both the plan holder and the beneficiary must sign the transfer form."}
            </span>
          </div>

          <Separator />

          {/* ---------- Step 1: Download ---------- */}
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Step 1 · Download form
            </p>
            <p className="text-xs text-muted-foreground">
              Print the form and have the required parties sign it.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={handleDownload}
              disabled={busy}
              className="w-full gap-2"
            >
              {downloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Preparing…
                </>
              ) : (
                <>
                  <FileDown className="h-4 w-4" />
                  Download Transfer Form (PDF)
                </>
              )}
            </Button>
          </div>

          <Separator />

          {/* ---------- Step 2: New plan holder ---------- */}
          <div className="space-y-3">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Step 2 · New plan holder details
              </p>
              <p className="text-xs text-muted-foreground">
                Prefilled from the beneficiary. Locked fields can&apos;t be
                edited here — use the beneficiary section if you need changes.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                id="nc-fname"
                label="First Name"
                value={form.f_name}
                onChange={(v) => setField("f_name", v)}
                disabled={busy}
                locked
                error={formErrors.f_name}
                required
              />

              <Field
                id="nc-lname"
                label="Last Name"
                value={form.l_name}
                onChange={(v) => setField("l_name", v)}
                disabled={busy}
                locked
                error={formErrors.l_name}
                required
              />

              <Field
                id="nc-mname"
                label="Middle Name"
                value={form.m_name}
                onChange={(v) => setField("m_name", v)}
                disabled={busy || !!form.m_name}
                locked={!!form.m_name}
                placeholder={form.m_name ? undefined : "e.g. Reyes"}
                hint={
                  form.m_name
                    ? "Locked — came from the beneficiary."
                    : "Not on file — enter if known."
                }
              />

              <Field
                id="nc-dob"
                label="Date of Birth"
                type="date"
                value={form.dob}
                onChange={(v) => setField("dob", v)}
                disabled={busy}
                locked
                error={formErrors.dob}
                required
              />

              <div className="space-y-1">
                <Label htmlFor="nc-sex">Sex</Label>
                <Select
                  value={form.sex}
                  onValueChange={(v) =>
                    setField("sex", v as "male" | "female")
                  }
                  disabled={busy}
                >
                  <SelectTrigger id="nc-sex">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="nc-civil">Civil Status</Label>
                <Select
                  value={form.civil_status}
                  onValueChange={(v) =>
                    setField(
                      "civil_status",
                      v as "single" | "married" | "widowed"
                    )
                  }
                  disabled={busy}
                >
                  <SelectTrigger id="nc-civil">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">Single</SelectItem>
                    <SelectItem value="married">Married</SelectItem>
                    <SelectItem value="widowed">Widowed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="sm:col-span-2">
                <Field
                  id="nc-address"
                  label="Address"
                  value={form.address}
                  onChange={(v) => setField("address", v)}
                  disabled={busy}
                  error={formErrors.address}
                  placeholder="e.g. 123 Rizal St, Barangay Poblacion, Manila"
                  required
                />
              </div>

              <Field
                id="nc-contact"
                label="Contact Number"
                value={form.contact_number}
                onChange={(v) => setField("contact_number", v)}
                disabled={busy}
                error={formErrors.contact_number}
                placeholder="e.g. 09171234567"
                required
              />

              <Field
                id="nc-email"
                label="Email (optional)"
                type="email"
                value={form.email}
                onChange={(v) => setField("email", v)}
                disabled={busy}
                error={formErrors.email}
                placeholder="e.g. maria.santos@example.com"
              />
            </div>
          </div>

          <Separator />

          {/* ---------- Step 3: Confirm ---------- */}
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Step 3 · Confirm transfer
            </p>
            <p className="text-xs text-muted-foreground">
              Once the signed form is back, type{" "}
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                {CONFIRM_WORD}
              </span>{" "}
              and confirm to complete the transfer.
            </p>

            <div className="relative">
              <Input
                id="transfer-confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder={CONFIRM_WORD}
                disabled={busy || !canComplete}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={confirmText.length > 0 && !isConfirmed}
                className={cn(
                  "pr-9 font-mono tracking-wider",
                  isConfirmed &&
                    "border-emerald-500 focus-visible:ring-emerald-500"
                )}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && isConfirmed && canComplete) {
                    e.preventDefault()
                    handleConfirm()
                  }
                }}
              />
              {isConfirmed && canComplete && (
                <CheckCircle2 className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />
              )}
            </div>

            {confirmText.length > 0 && !isConfirmed && canComplete && (
              <p className="text-[11px] text-muted-foreground">
                Keep typing — it must match exactly.
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="border-t px-6 py-4 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={busy}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="default"
            onClick={handleConfirm}
            disabled={busy || !isConfirmed || !canComplete}
            title={
              !canComplete
                ? "Add a beneficiary to this package first"
                : !isConfirmed
                  ? `Type "${CONFIRM_WORD}" to enable`
                  : undefined
            }
            className={cn(
              "gap-2",
              isConfirmed &&
                canComplete &&
                "bg-emerald-600 hover:bg-emerald-700"
            )}
          >
            {confirming ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Transferring…
              </>
            ) : (
              <>
                <CheckCheck className="h-4 w-4" />
                Confirm Transfer
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Helper: field with label + error ---------- */

function Field({
  id,
  label,
  value,
  onChange,
  disabled,
  error,
  type = "text",
  required,
  locked,
  placeholder,
  hint,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  error?: string
  type?: string
  required?: boolean
  locked?: boolean
  placeholder?: string
  hint?: string
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="flex items-center gap-1.5">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
        {locked && <Lock className="h-3 w-3 text-muted-foreground" />}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        readOnly={locked}
        placeholder={placeholder}
        aria-invalid={!!error}
        className={cn(
          locked &&
            "cursor-not-allowed bg-muted/50 text-muted-foreground focus-visible:ring-0"
        )}
      />
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

/* ---------- Helper: party row ---------- */

function PartyRow({
  icon,
  role,
  name,
  status,
  tone,
}: {
  icon: React.ReactNode
  role: string
  name: string
  status: string
  tone: "default" | "muted" | "warning"
}) {
  const toneClasses = {
    default: "border-border",
    muted: "border-border opacity-70",
    warning:
      "border-amber-300 bg-amber-50/60 dark:border-amber-800 dark:bg-amber-950/20",
  }

  return (
    <div
      className={
        "flex items-center gap-3 rounded-lg border p-3 " + toneClasses[tone]
      }
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {role}
        </p>
        <p className="truncate text-sm font-medium">{name}</p>
      </div>
      <Badge variant="outline" className="shrink-0 text-xs">
        {status}
      </Badge>
    </div>
  )
}

export default TransferPackageModal