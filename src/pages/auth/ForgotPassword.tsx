import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Mail, ArrowLeft } from "lucide-react"
import { useState } from "react"
import type { User } from "@/types/auth.types.ts"
import * as React from "react"
import { requestResetPassword } from "@/services/auth.service.ts"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { Link } from "react-router-dom"

const ForgotPassword = () => {
  const [data, setData] = useState<{email: User['email']}>({ 'email': "" });
  const [errors, setErrors] = useState<Record<string, string[]> | null>()
  const [loading, setLoading] = useState<boolean>(false);


  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    setLoading(true);
    e.preventDefault();

    try {
      const response = await requestResetPassword(data);

      setErrors(null)
      toast.success(response?.message);
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.status === 422) {
        // @ts-ignore
        setErrors(axiosError.response?.data.errors)
      }

      console.error(error)
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <div className="mb-2 flex justify-center">
              <div className="rounded-full bg-primary/10 p-3">
                <Mail className="h-6 w-6 text-primary" />
              </div>
            </div>
            <CardTitle className="text-center text-2xl font-semibold tracking-tight">
              Forgot Password
            </CardTitle>
            <CardDescription className="text-center">
              Enter your email address and we'll send you a reset link.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              {errors?.email && (
                <p className="text-sm text-red-400">{errors.email}</p>
              )}
              <Input
                name="email"
                id="email"
                type="email"
                placeholder="name@example.com"
                value={data.email}
                onChange={(e) => {
                  setData({ email: e.target.value })
                }}
                aria-invalid={!!errors?.email}
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button className="w-full" type="submit">
              {loading ? "Sending..." : "Send Reset Link"}
            </Button>
            <Link to="/auth/login" className="w-full">
              <Button variant="ghost" className="w-full cursor-pointer" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Login
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}

export default ForgotPassword
