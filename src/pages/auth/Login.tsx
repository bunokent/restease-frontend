import { Button } from "@/components/ui/button.tsx"
import { Label } from "@/components/ui/label.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { Input } from "@/components/ui/input.tsx"
import {
  fetchCsrf,
  fetchRoles,
  fetchUser,
  login,
} from "@/services/auth.service.ts"
import type { LoginUser, ApiRole } from "@/types/auth.types.ts"
import type { AxiosError } from "axios"
import { Link, useLoaderData } from "react-router-dom"
import { type ChangeEvent, useState } from "react"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { toast } from "sonner"
import * as React from "react"
import SideRays from "@/components/react_bits/SideRays"
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react"

interface RoleOptions {
  label: string
  value: string
}

// eslint-disable-next-line react-refresh/only-export-components
export const loginLoader = async () => {
  try {
    const response = await fetchRoles()
    return response.data
  } catch (error) {
    const axiosError = error as AxiosError
    console.error(axiosError)
  }
}

const Login = () => {
  const apiData: ApiRole[] = useLoaderData<ApiRole[]>()
  const year = new Date().getFullYear()
  const [showPassword, setShowPassword] = useState<boolean>(false)

  const roleOptions: RoleOptions[] = apiData
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((option) => ({
      label: option.name,
      value: option.name.toLowerCase().replace(" ", "_"),
    }))

  const [loading, setLoading] = useState<boolean>(false)

  const [data, setData] = useState<LoginUser>({
    email: "",
    password: "",
    role: "",
  })

  const [errors, setErrors] = useState<Record<string, string[]> | null>()
  const [credentialError, setCredentialError] = useState<string | null>()
  const { setUser } = useAuth()

  function handleChangeInput(event: ChangeEvent<HTMLInputElement>) {
    const { value, name } = event.target

    setData((prev) => ({ ...prev, [name]: value }))
  }

  function handleSelectedRole(value: string) {
    setData((prev) => ({ ...prev, role: value }))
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
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        setErrors(axiosError.response?.data.errors)
      } else {
        setErrors(null)
      }

      if (axiosError.status === 401) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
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
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* =====================================================
        LEFT SIDE BACKGROUND
        ALWAYS DARK — DO NOT CHANGE WITH THEME
        ===================================================== */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-full lg:w-1/2">
        {/* Dark background */}
        <div className="absolute inset-0 bg-[#030712]" />

        {/* Grid */}
        <div className="absolute inset-0 [background-image:linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:50px_50px] opacity-60" />

        {/* Side Rays — keep blue exactly like dark mode */}
        <div className="absolute inset-0">
          <SideRays rayColor1="#1447e6" rayColor2="#8ec5ff" />
        </div>

        {/* Fade toward center */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#030712]" />
      </div>

      {/* =====================================================
        VERTICAL DIVIDER
        ===================================================== */}
      <div className="pointer-events-none absolute inset-y-0 left-1/2 z-[5] hidden w-px bg-white/10 lg:block" />

      {/* =====================================================
        MAIN CONTENT
        ===================================================== */}
      <div className="relative z-10 grid min-h-screen grid-cols-1 lg:grid-cols-2">
        {/* ===================================================
          LEFT CONTENT
          ALWAYS DARK
          =================================================== */}
        <div className="relative hidden min-h-screen flex-col justify-between px-12 py-12 lg:flex">
          {/* BRAND */}
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg">
              <span className="text-lg font-bold">SW</span>
            </div>

            <span className="text-sm font-semibold tracking-[0.18em] text-white/70">
              ST. WILLIAM
            </span>
          </div>

          {/* HERO CONTENT */}
          <div className="max-w-lg pb-16">
            <p className="mb-6 text-xs font-semibold tracking-[0.25em] text-blue-500 uppercase">
              Funeral Services Portal
            </p>

            <h1 className="max-w-md font-serif text-5xl leading-[1.08] font-medium tracking-tight text-white xl:text-6xl">
              Serving families
              <br />
              with care &amp;
              <br />
              compassion.
            </h1>

            <p className="mt-7 text-justify text-base leading-7 text-white/50">
              Secure access to the St. William funeral home management portal.
              Manage services, client records, arrangements, and daily
              operations in one centralized system.
            </p>
          </div>

          {/* FOOTER */}
          <div className="flex items-center gap-3 text-xs text-white/30">
            <span>{`© ${year} St. William Funeral Home`}</span>

            <span>•</span>

            <span>All rights reserved</span>
          </div>
        </div>

        <div className="relative flex min-h-screen items-center justify-center bg-background px-6 py-12 sm:px-10 lg:px-16">
          <div className="w-full max-w-[475px]">
            <div className="mb-10">
              <div className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
                Sign in to your account
              </div>

              <p className="mt-2 text-base text-muted-foreground">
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
                    <p className="text-xs text-destructive">
                      {errors.email[0]}
                    </p>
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
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>

                  {errors?.password && (
                    <p className="text-xs text-destructive">
                      {errors.password[0]}
                    </p>
                  )}
                </div>

                <div className="grid gap-2.5">
                  <Label
                    htmlFor="role"
                    className="text-sm font-medium text-foreground"
                  >
                    <User className="h-4 w-4" />
                    Role
                  </Label>

                  <Select
                    items={roleOptions}
                    id="role"
                    disabled={roleOptions.length <= 0}
                    onValueChange={(value) =>
                      handleSelectedRole(value as string)
                    }
                  >
                    <SelectTrigger className="w-full rounded-lg border-border bg-background px-4 py-6.5 text-base shadow-none focus:ring-2 focus:ring-primary/20">
                      <SelectValue
                        placeholder={
                          roleOptions.length > 0
                            ? "Select your role"
                            : "No roles available"
                        }
                      />
                    </SelectTrigger>

                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Roles</SelectLabel>

                        {roleOptions.map((role) => (
                          <SelectItem
                            className="py-2"
                            key={role.value}
                            value={role.value}
                          >
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>

                  {errors?.role && (
                    <p className="text-xs text-destructive">{errors.role[0]}</p>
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
        </div>
      </div>
    </div>
  )
}

export default Login
