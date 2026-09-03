import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Mail, ArrowLeft } from "lucide-react"
import { useState } from "react"
import type { User } from "@/types/auth.types.ts"
import * as React from "react"
import { requestResetPassword } from "@/services/auth.service.ts"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { Link } from "react-router-dom"

const ForgotPassword = () => {
  const [data, setData] = useState<{ email: User["email"] }>({ email: "" })
  const [errors, setErrors] = useState<Record<string, string[]> | null>()
  const [loading, setLoading] = useState<boolean>(false)

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    setLoading(true)
    e.preventDefault()

    try {
      const response = await requestResetPassword(data)

      setErrors(null)
      toast.success(response?.message)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.status === 422) {
        // @ts-ignore
        setErrors(axiosError.response?.data.errors)
      }

      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-[475px]">
      <div className="mb-10">
        <div className="mb-5 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
            <Mail className="h-6 w-6 text-primary" />
          </div>
        </div>

        <div className="text-center font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Forgot your password?
        </div>

        <p className="mt-2 text-center text-base leading-6 text-muted-foreground">
          Enter your email address and we'll send you a link to reset your
          password.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-7">
          <div className="grid gap-2.5">
            <Label
              htmlFor="email"
              className="flex items-center gap-2 text-sm font-medium text-foreground"
            >
              <Mail className="h-4 w-4" />
              Email address
            </Label>

            <Input
              name="email"
              id="email"
              type="email"
              placeholder="Enter your email"
              value={data.email}
              onChange={(e) => {
                setData({ email: e.target.value })
              }}
              aria-invalid={!!errors?.email}
              className="h-14 rounded-lg border-border bg-background px-4 text-base shadow-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
            />

            {errors?.email && (
              <p className="text-xs text-destructive">{errors.email[0]}</p>
            )}
          </div>

          <Button
            className="h-14 w-full rounded-lg text-base font-semibold shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25"
            type="submit"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </Button>

          <div className="flex justify-center">
            <Link
              to="/auth/login"
              className="flex items-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Login
            </Link>
          </div>

          <div className="text-center">
            <p className="text-xs leading-5 text-muted-foreground">
              Enter the email associated with your account to receive a password
              reset link.
            </p>
          </div>
        </div>
      </form>
    </div>
  )
}

export default ForgotPassword
