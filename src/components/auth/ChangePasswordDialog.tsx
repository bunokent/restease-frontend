import * as React from "react"
import { useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { Eye, EyeOff, Loader2, Lock, MailCheck, ShieldCheck } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { changePassword } from "@/services/auth.service"

interface Props {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  onSuccess?: () => void
}

function FieldFeedback({ error, hint }: { error?: string; hint?: string }) {
  return (
    <p
      className={cn(
        "min-h-[1.125rem] text-xs leading-[1.125rem] break-words",
        error ? "text-red-500" : "text-muted-foreground"
      )}
    >
      {error ?? hint ?? ""}
    </p>
  )
}

const ChangePasswordDialog = ({ open, setOpen, onSuccess }: Props) => {
  const { user } = useAuth()

  const [currentPassword, setCurrentPassword] = useState("")
  const [password, setPassword] = useState("")
  const [passwordConfirmation, setPasswordConfirmation] = useState("")
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState(false)
  const [showCurrent, setShowCurrent] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  function resetForm() {
    setCurrentPassword("")
    setPassword("")
    setPasswordConfirmation("")
    setErrors(null)
    setLoading(false)
    setShowCurrent(false)
    setShowPassword(false)
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) resetForm()
    setOpen(nextOpen)
  }

  function clearError(field: string) {
    setErrors((prev) => {
      if (!prev?.[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  function handleApiError(error: unknown) {
    const axiosError = error as AxiosError
    if (axiosError.response?.status === 422) {
      // @ts-expect-error - 422 bodies are untyped repo-wide
      setErrors(axiosError.response?.data?.errors ?? null)
      return
    }
    setErrors(null)
    toast.error(
      (axiosError.response?.data as { message?: string } | undefined)
        ?.message ?? "Something went wrong. Please try again."
    )
  }

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: Record<string, string[]> = {}

    if (!currentPassword) {
      nextErrors.current_password = ["Please enter your current password."]
    }
    if (!password) {
      nextErrors.password = ["Please enter a new password."]
    } else if (password.length < 6) {
      nextErrors.password = ["Password must be at least 6 characters."]
    }
    if (password !== passwordConfirmation) {
      nextErrors.password_confirmation = ["Passwords do not match."]
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setLoading(true)
    try {
      const response = await changePassword({
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
      })
      setErrors(null)
      toast.success(response?.message ?? "Password changed successfully.")
      onSuccess?.()
      resetForm()
      setOpen(false)
    } catch (error) {
      handleApiError(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-md flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        {/* Header */}
        <div className="shrink-0 border-b bg-gradient-to-br from-primary/10 via-background to-background px-5 pt-6 pb-5 sm:px-6">
          <DialogHeader>
            <div className="flex items-start gap-3 pr-8">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-lg font-semibold tracking-tight">
                  Change password
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs leading-relaxed">
                  Enter your current password and choose a new one to keep your
                  account secure.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-5 sm:px-6"
        >
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label
                htmlFor="current_password"
                className="flex items-center gap-2 text-sm font-medium"
              >
                <Lock className="h-4 w-4" />
                Current password
              </Label>
              <div className="relative">
                <Input
                  id="current_password"
                  name="current_password"
                  type={showCurrent ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your current password"
                  value={currentPassword}
                  onChange={(event) => {
                    setCurrentPassword(event.target.value)
                    clearError("current_password")
                  }}
                  aria-invalid={!!errors?.current_password}
                  disabled={loading}
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowCurrent((value) => !value)}
                  aria-label={showCurrent ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showCurrent ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <FieldFeedback
                error={errors?.current_password?.[0]}
                hint="Your current password is required to make this change."
              />
            </div>

            <div className="grid gap-2">
              <Label
                htmlFor="new_password"
                className="flex items-center gap-2 text-sm font-medium"
              >
                <Lock className="h-4 w-4" />
                New password
              </Label>
              <div className="relative">
                <Input
                  id="new_password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Enter a new password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    clearError("password")
                  }}
                  aria-invalid={!!errors?.password}
                  disabled={loading}
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <FieldFeedback
                error={errors?.password?.[0]}
                hint="At least 6 characters with a number and symbol, and different from your current password."
              />
            </div>

            <div className="grid gap-2">
              <Label
                htmlFor="confirm_password"
                className="flex items-center gap-2 text-sm font-medium"
              >
                <ShieldCheck className="h-4 w-4" />
                Confirm new password
              </Label>
              <Input
                id="confirm_password"
                name="password_confirmation"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                value={passwordConfirmation}
                onChange={(event) => {
                  setPasswordConfirmation(event.target.value)
                  clearError("password_confirmation")
                }}
                aria-invalid={!!errors?.password_confirmation}
                disabled={loading}
                className="h-11"
              />
              <FieldFeedback error={errors?.password_confirmation?.[0]} />
            </div>

            <div className="rounded-xl border bg-muted/40 p-3.5">
              <div className="flex items-start gap-3">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  We'll send a confirmation to{" "}
                  <span className="font-medium text-foreground">
                    {user?.email ?? "your email"}
                  </span>{" "}
                  once your password has been changed.
                </p>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full font-medium"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Changing password…
                </>
              ) : (
                <>
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Change password
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default ChangePasswordDialog
