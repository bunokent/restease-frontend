import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Label } from "@/components/ui/label.tsx"
import {
  Select,
  SelectContent, SelectGroup, SelectItem, SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { Input } from "@/components/ui/input.tsx"
import { fetchCsrf, fetchRoles, fetchUser, login } from "@/services/auth.service.ts"
import type { LoginUser, ApiRole } from "@/types/auth.types.ts"
import type { AxiosError } from "axios"
import { useLoaderData } from "react-router-dom"
import { type ChangeEvent, useState } from "react"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { toast } from "sonner"
import * as React from "react"

interface RoleOptions {
  label: string;
  value: number | null;
}

// eslint-disable-next-line react-refresh/only-export-components
export const loginLoader= async ()  => {
  try {
    const response = await fetchRoles();
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;

    if (axiosError.status === 500) {
      toast.error("Something went wrong. Please try again later.")
    }
  }
}

const Login = () => {
  const roleOptions: RoleOptions[] = [
    {
      label: "Select Role",
      value: null,
    },
    ...useLoaderData<ApiRole[]>().sort((a, b) => a.name.localeCompare(b.name))
      .map(role => ({
    label: role.name,
    value: role.id
  }))
  ];

  const [data, setData] = useState<LoginUser>({
    email: "",
    password: "",
    role: null,
  })

  const [errors, setErrors] = useState<Record<string, string[]> |  null>();
  const [credentialError, setCredentialError] = useState<string | null>();
  const { setUser } = useAuth()

  function handleChangeInput(event: ChangeEvent<HTMLInputElement>) {
    const {value, name} = event.target;

    setData((prev) => ({...prev, [name]: value}));
  }

  function handleSelectedRole(value: number | null) {
    setData((prev) => ({ ...prev, role: value }))
  }


  async function handleLogin(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      await fetchCsrf()
      const messageRes = await login(data);

      const response = await fetchUser()
      setUser(response?.data)
      toast.success(messageRes?.message);
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.status === 422) {
        // @ts-ignore
        setErrors(axiosError.response?.data.errors)
      } else {
        setErrors(null)
      }

      if (axiosError.status === 401) {
        // @ts-ignore
        setCredentialError(axiosError.response?.data.message)
      } else {
        setCredentialError(null)
      }
    }
  }

  return (
    <div className="flex  flex-col justify-center md:grid min-h-screen grid-cols-1 md:grid-cols-2">
      {/* left side */}
      <div className="flex items-center justify-center dark:md:bg-black/50 md:bg-stone-200">
        <p className="sm:mb-10 text-3xl font-extrabold">St. William</p>
      </div>

      {/*  right side */}
      <div className="flex items-center justify-center">
        <Card className="">
          <CardHeader>
            <CardTitle className="text-center text-xl font-extrabold">
              Login to your account
            </CardTitle>
            { credentialError &&
              <p className="text-red-400 text-sm text-center">{credentialError}</p>
            }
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
                    onValueChange={(value: number | null) =>
                      handleSelectedRole(value)
                    }
                  >
                    <SelectTrigger className="w-full max-w-80">
                      <SelectValue />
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
                <Button type="submit" className="cursor-pointer">
                  Login
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default Login;