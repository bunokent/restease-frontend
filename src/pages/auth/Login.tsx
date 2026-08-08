import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx"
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
    <div className="flex min-h-screen grid-cols-1 flex-col justify-center md:grid md:grid-cols-2">
      {/* left side */}
      <div className="flex items-center justify-center md:bg-stone-200 dark:md:bg-black/50">
        <p className="text-3xl font-extrabold sm:mb-10">St. William</p>
      </div>

      {/*  right side */}
      <div className="flex items-center justify-center">
        <Card className="">
          <CardHeader>
            <CardTitle className="text-center text-xl font-extrabold">
              Login to your account
            </CardTitle>
            {credentialError && (
              <p className="text-center text-sm text-red-400">
                {credentialError}
              </p>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => handleLogin(e)}>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  {errors?.email && (
                    <p className="text-[12px] text-red-400">
                      {errors?.email[0]}
                    </p>
                  )}
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="Enter your email"
                    className="w-80 p-4"
                    onChange={(e) => handleChangeInput(e)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password">Password</Label>
                  {errors?.password && (
                    <p className="text-[12px] text-red-400">
                      {errors?.password[0]}
                    </p>
                  )}
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Enter your password"
                    className="w-80 p-4"
                    onChange={(e) => handleChangeInput(e)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="role">Role</Label>
                  {errors?.role && (
                    <p className="text-[12px] text-red-400">
                      {errors?.role[0]}
                    </p>
                  )}
                  <Select
                    items={roleOptions}
                    id="role"
                    disabled={roleOptions.length <= 0}
                    onValueChange={(value) =>
                      handleSelectedRole(value as string)
                    }
                  >
                    <SelectTrigger className="w-full max-w-80">
                      <SelectValue
                        placeholder={
                          roleOptions.length > 0
                            ? "Select Role"
                            : "No roles available"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Roles</SelectLabel>
                        {roleOptions.map((role) => (
                          <SelectItem key={role.value} value={role.value}>
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="submit"
                  className="cursor-pointer"
                  disabled={loading}
                >
                  {loading ? "Logging in..." : "Login"}
                </Button>
                <div className="w-full text-right">
                  <Link to="/auth/forgot-password" className="w-full">
                    <Button className="w-full cursor-pointer" variant="outline">
                      Forgot Password?
                    </Button>
                  </Link>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default Login
