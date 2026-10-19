import { useState } from "react"
import type { UpdatePayrollSettingsRequest } from "@/types/hris.type.ts"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Button } from "@/components/ui/button.tsx"
import * as React from "react"
import type { AxiosError } from "axios"
import { updatePayrollSettings } from "@/services/hris.service.ts"
import { Spinner } from "@/components/ui/spinner.tsx"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import { useRevalidator } from "react-router-dom"

interface Props {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  nightStarts?: string
  nightEnds?: string
}

const DEFAULTS: UpdatePayrollSettingsRequest = {
  night_starts: "18:00",
  night_ends: "01:00",
}

const PayrollSettingsDialog = ({
  open,
  setOpen,
  nightStarts,
  nightEnds,
}: Props) => {
  const [data, setData] = useState<UpdatePayrollSettingsRequest>(() => ({
    night_starts: nightStarts ?? DEFAULTS.night_starts,
    night_ends: nightEnds ?? DEFAULTS.night_ends,
  }))
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState(false)
  const revalidator = useRevalidator()

  function handleOpenChange(next: boolean) {
    if (loading && !next) return
    setOpen(next)

    // Discard any unsaved edits when the dialog closes.
    if (!next) {
      setData({
        night_starts: nightStarts ?? DEFAULTS.night_starts,
        night_ends: nightEnds ?? DEFAULTS.night_ends,
      })
      setErrors(null)
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await updatePayrollSettings(data)
      toast.success(response?.message)
      setErrors(null)
      setOpen(false)
      revalidator.revalidate()
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>

      if (axiosError.response?.status === 422) {
        setErrors(axiosError.response.data?.errors ?? null)
      } else {
        toast.error(
          axiosError.response?.data?.message ??
            "Something went wrong. Please try again."
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-md">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="text-xl">Payroll Settings</DialogTitle>
          <DialogDescription>
            Tasks completed inside this window are priced at the night rate.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="night_starts">Night starts</Label>
                <Input
                  id="night_starts"
                  type="time"
                  value={data.night_starts}
                  onChange={(e) =>
                    setData((prev) => ({
                      ...prev,
                      night_starts: e.target.value,
                    }))
                  }
                  required
                />
                {errors?.night_starts && (
                  <p className="text-xs text-destructive">
                    {errors.night_starts[0]}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="night_ends">Night ends</Label>
                <Input
                  id="night_ends"
                  type="time"
                  value={data.night_ends}
                  onChange={(e) =>
                    setData((prev) => ({ ...prev, night_ends: e.target.value }))
                  }
                  required
                />
                {errors?.night_ends && (
                  <p className="text-xs text-destructive">
                    {errors.night_ends[0]}
                  </p>
                )}
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              The night window may span midnight — the default runs from 6:00 PM
              to 1:00 AM. Roles without a night rate keep their flat day rate
              around the clock.
            </p>
          </div>

          <DialogFooter className="border-t bg-muted/30 px-6 py-4 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Spinner className="size-4" />}
              Save Settings
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default PayrollSettingsDialog
