import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useState } from "react"
import type { SetupPassword } from "@/types/auth.types.ts"
import * as React from "react"
import { submitSetup } from "@/services/auth.service.ts"
import type { AxiosError } from "axios"
import { useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

const Setup = () => {
  const [searchParams] = useSearchParams();

  const token = searchParams.get('token');
  const [loading, setLoading] = useState<boolean>(false);
  const [data, setData] = useState<SetupPassword>({
    password: "",
    password_confirmation: "",
    token: token ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string[]> | null>();
  const navigate = useNavigate();


  function handleChange(e: React.ChangeEvent<HTMLInputElement>)  {
    const {name, value} = e.target;

    setData((prev) => ({...prev, [name]: value}));
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    setLoading(true);
    e.preventDefault();

    try {
      const response=  await submitSetup(data);

      console.log(response)
      setErrors(null);

      navigate('/auth/login');
      toast.success(response?.message ?? "Password updated successfully.");
    } catch (error) {
      const axiosError = error as AxiosError;

      // @ts-ignore
      setErrors(axiosError.response?.data.errors);
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <form onSubmit={handleSubmit}>
          <CardHeader className="mb-5">
            <CardTitle className="text-center text-2xl font-semibold tracking-tight">
              Set up your account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              {errors?.password && (
                <p className="text-sm text-red-400">
                  {errors.password[0]}
                </p>
              )}
              <Input
                name="password"
                id="password"
                type="password"
                placeholder="Enter your password"
                value={data.password}
                onChange={(e) => handleChange(e)}
                aria-invalid={!!errors?.password}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password_confirmation">Confirm Password</Label>
              <Input
                name="password_confirmation"
                id="password_confirmation"
                type="password"
                placeholder="Confirm your password"
                value={data.password_confirmation}
                onChange={(e) => handleChange(e)}
              />
            </div>
          </CardContent>
          <CardFooter className="mt-5">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Submitting..." : "Submit"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}

export default Setup;