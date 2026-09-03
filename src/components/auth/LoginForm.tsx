import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { fetchCsrf, fetchUser, login } from "@/services/auth.service.ts"
import type { LoginUser } from "@/types/auth.types.ts"
import type { AxiosError } from "axios"
import { Eye, EyeOff, Lock, Mail } from "lucide-react"
import { type ChangeEvent, useState } from "react"
import * as React from "react"
import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { toast } from "sonner"

const LoginForm = () => {
  const [showPassword, setShowPassword] = useState<boolean>(false)

  const [loading, setLoading] = useState<boolean>(false)

  const [data, setData] = useState<LoginUser>({
    email: "",
    password: "",
  })

  const [errors, setErrors] = useState<Record<string, string[]> | null>()

  const [credentialError, setCredentialError] = useState<string | null>()

  const { setUser } = useAuth()

  function handleChangeInput(event: ChangeEvent<HTMLInputElement>) {
    const { value, name } = event.target

    setData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  async function handleLogin(event: React.SubmitEvent<HTMLFormElement>) {
    setLoading(true)
    event.preventDefault()

    try {
      await fetchCsrf()

      const messageRes = await login(data)

      const response = await fetchUser()
      setUser(response?.data)

      toast.success(messageRes?.message)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.status === 422) {
        // @ts-expect-error
        setErrors(axiosError.response?.data.errors)
      } else {
        setErrors(null)
      }

      if (axiosError.status === 401) {
        // @ts-expect-error
        setCredentialError(axiosError.response?.data.message)
      } else {
        setCredentialError(null)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-[475px]">
      <div className="mb-10">
        <div className="text-center font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Sign in to your account
        </div>

        <p className="mt-2 text-center text-base text-muted-foreground">
          Enter your credentials to access the portal
        </p>
      </div>

      <form onSubmit={(e) => handleLogin(e)}>
        <div className="grid gap-7">
          <div className="grid gap-2.5">
            <Label
              htmlFor="email"
              className="text-sm font-medium text-foreground"
            >
              <Mail className="h-4 w-4" />
              Email address
            </Label>

            <Input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              className="h-14 rounded-lg border-border bg-background px-4 text-base shadow-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
              onChange={(e) => handleChangeInput(e)}
            />

            {errors?.email && (
              <p className="text-xs text-destructive">{errors.email[0]}</p>
            )}
          </div>

          <div className="grid gap-2.5">
            <Label
              htmlFor="password"
              className="flex items-center gap-2 text-sm font-medium text-foreground"
            >
              <Lock className="h-4 w-4" />
              Password
            </Label>

            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                className="h-14 rounded-lg border-border bg-background px-4 pr-12 text-base shadow-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
                onChange={(e) => handleChangeInput(e)}
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-4 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            {errors?.password && (
              <p className="text-xs text-destructive">{errors.password[0]}</p>
            )}
          </div>

          {credentialError && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {credentialError}
            </div>
          )}

          <div className="-mt-2 flex justify-end">
            <Link
              to="/auth/forgot-password"
              className="text-sm font-medium text-primary transition-colors hover:text-primary/80"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="h-14 w-full rounded-lg text-base font-semibold shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25"
          >
            {loading ? "Logging in..." : "Sign in to portal"}
          </Button>

          <div className="text-center">
            <p className="text-xs leading-5 text-muted-foreground">
              Securely sign in to continue to your account.
            </p>
          </div>
        </div>
      </form>
    </div>
  )
}

export default LoginForm
