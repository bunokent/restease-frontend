import { useEffect, useState } from "react"
import { useLoaderData, useRevalidator } from "react-router-dom"
import { toast } from "sonner"
import { RefreshCw, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { updateCompany, getCompany } from "@/services/company.service"
import { cn } from "@/lib/utils"
import type { AxiosError } from "axios"

interface CompanyFormData {
  company_name: string
  logo_path: string | null
  vision: string | null
  mission: string | null
  address: string | null
  phone_number: string | null
  email: string | null
  office_hours: string | null
  emergency_support_number: string | null
}

/* ============================================================
 * LOADER
 * ============================================================ */

export const companyAssignmentLoader = async () => {
  try {
    const company = await getCompany()
    return { company }
  } catch (error) {
    console.error("Failed to load company info:", error)
    throw new Error("Failed to load company info")
  }
}

/* ============================================================
 * PAGE
 * ============================================================ */

const CompanyAssignment = () => {
  const loaded = useLoaderData() as {
    company: any
  }
  const { revalidate } = useRevalidator()

  const [form, setForm] = useState<CompanyFormData>({
    company_name: loaded.company?.company_name ?? "",
    logo_path: loaded.company?.logo_path ?? "",
    vision: loaded.company?.vision ?? "",
    mission: loaded.company?.mission ?? "",
    address: loaded.company?.address ?? "",
    phone_number: loaded.company?.phone_number ?? "",
    email: loaded.company?.email ?? "",
    office_hours: loaded.company?.office_hours ?? "",
    emergency_support_number: loaded.company?.emergency_support_number ?? "",
  })

  const [submitting, setSubmitting] = useState(false)

  const handleFieldChange = (
    key: keyof CompanyFormData,
    value: string
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      await updateCompany(form)
      toast.success("Company information updated successfully.")
      await revalidate()
    } catch (error: any) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message ??
          "Failed to update company information."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 p-5">
      {/* ---------- Page header ---------- */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Operations
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Save className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Company Settings
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Manage company information displayed on the website and used in
              communications.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => revalidate()}
              disabled={submitting}
              aria-label="Refresh company info"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ---------- Form ---------- */}
      <div className="min-h-0 flex-1">
        <div className="max-w-3xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-lg border bg-card p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-6">
                Company Information
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Company Name</Label>
                  <Input
                    value={form.company_name}
                    onChange={(e) =>
                      handleFieldChange("company_name", e.target.value)
                    }
                    disabled={submitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={form.email ?? ""}
                    onChange={(e) =>
                      handleFieldChange("email", e.target.value)
                    }
                    disabled={submitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    type="tel"
                    value={form.phone_number ?? ""}
                    onChange={(e) =>
                      handleFieldChange("phone_number", e.target.value)
                    }
                    disabled={submitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Emergency Support Number</Label>
                  <Input
                    type="tel"
                    value={form.emergency_support_number ?? ""}
                    onChange={(e) =>
                      handleFieldChange(
                        "emergency_support_number",
                        e.target.value
                      )
                    }
                    disabled={submitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Office Hours</Label>
                  <Input
                    value={form.office_hours ?? ""}
                    onChange={(e) =>
                      handleFieldChange("office_hours", e.target.value)
                    }
                    disabled={submitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input
                    value={form.address ?? ""}
                    onChange={(e) =>
                      handleFieldChange("address", e.target.value)
                    }
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className="space-y-2 mt-4">
                <Label>Vision</Label>
                <Input
                  value={form.vision ?? ""}
                  onChange={(e) =>
                    handleFieldChange("vision", e.target.value)
                  }
                  disabled={submitting}
                />
              </div>

              <div className="space-y-2">
                <Label>Mission</Label>
                <Input
                  value={form.mission ?? ""}
                  onChange={(e) =>
                    handleFieldChange("mission", e.target.value)
                  }
                  disabled={submitting}
                />
              </div>

              <div className="space-y-2">
                <Label>Logo Path</Label>
                <Input
                  value={form.logo_path ?? ""}
                  onChange={(e) =>
                    handleFieldChange("logo_path", e.target.value)
                  }
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={submitting} className="w-auto">
                {submitting ? (
                  <>
                    <Save className="mr-2 h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default CompanyAssignment