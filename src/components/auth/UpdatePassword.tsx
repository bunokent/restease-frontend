import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import type { TokenType, UpdatePasswordForm } from "@/types/auth.types.ts"
import * as React from "react"
import { updatePassword } from "@/services/auth.service.ts"
import type { AxiosError } from "axios"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { Lock, KeyRound } from "lucide-react"

interface Props {
  title: string
  token: string
  token_type: TokenType
}

const UpdatePassword = ({ title, token, token_type }: Props) => {
  const [loading, setLoading] = useState(false)

  const [data, setData] = useState<UpdatePasswordForm>({
    password: "",
    password_confirmation: "",
    token: token ?? "",
    token_type: token_type,
  })

  const [errors, setErrors] = useState<Record<string, string[]> | null>()
  const navigate = useNavigate()

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target

    setData((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await updatePassword(data)

      setErrors(null)

      navigate("/auth/login")
      toast.success(response?.message ?? "Password updated successfully.")
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.status === 422) {
        // @ts-ignore
        setErrors(axiosError.response?.data.errors)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <div className="text-center font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {title}
          </div>

          <p className="mt-2 text-center text-base text-muted-foreground">
            Create a new password to secure your account
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-5">
            <div className="grid gap-2.5">
              <Label
                htmlFor="password"
                className="text-sm font-medium text-foreground"
              >
                <Lock className="h-4 w-4" />
                Password
              </Label>

              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Enter your password"
                value={data.password}
                onChange={handleChange}
                aria-invalid={!!errors?.password}
                className="h-14 rounded-lg border-border bg-background px-4 text-base shadow-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />

              {errors?.password && (
                <p className="text-sm text-destructive">{errors.password[0]}</p>
              )}
            </div>

            <div className="grid gap-2.5">
              <Label
                htmlFor="password_confirmation"
                className="text-sm font-medium text-foreground"
              >
                <KeyRound className="h-4 w-4" />
                Confirm Password
              </Label>

              <Input
                id="password_confirmation"
                name="password_confirmation"
                type="password"
                placeholder="Confirm your password"
                value={data.password_confirmation}
                onChange={handleChange}
                aria-invalid={!!errors?.password_confirmation}
                className="h-14 rounded-lg border-border bg-background px-4 text-base shadow-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />

              {errors?.password_confirmation && (
                <p className="text-sm text-destructive">
                  {errors.password_confirmation[0]}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="mt-2 h-14 w-full rounded-lg text-base font-medium"
              disabled={loading}
            >
              {loading ? "Updating password..." : "Update Password"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default UpdatePassword
