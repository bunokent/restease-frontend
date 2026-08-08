import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Separator } from "@/components/ui/separator.tsx"
import { Card, CardContent } from "@/components/ui/card.tsx"
import { Avatar, AvatarFallback } from "@/components/ui/avatar.tsx"
import {
  Badge,
  BadgeCheck,
  Briefcase,
  Clock,
  Hash,
  Mail,
  MapPin,
  Mars,
  Venus,
  Phone,
  User,
  Send,
  Loader2,
} from "lucide-react"
import { ucwords } from "@/lib/string_helpers.ts"
import { Button } from "@/components/ui/button.tsx"
import { toast } from "sonner"
import { sendEmailVerification } from "@/services/auth.service.ts"
import { useState } from "react"
import type { Employee } from "@/types/hris.type.ts"

interface Props {
  employee: Employee
}

const EmployeeProfile = ({ employee }: Props) => {
  const [loading, setLoading] = useState<boolean>(false)
  async function handleSendEmailVerification() {
    setLoading(true)
    try {
      const response = await sendEmailVerification({
        email: employee.user?.email ?? "",
      })

      toast.success(response?.message)
    } catch (error) {
      console.error(error)
      toast.error("Please try again later.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      {/* Profile Header Card */}
      <Card className="overflow-hidden">
        <div className="bg-linear-to-r from-slate-800 to-slate-700 px-8 py-12">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
            <Avatar className="h-24 w-24 border-4 border-white/20 text-2xl font-semibold shadow-lg">
              <AvatarFallback className="bg-white/10 text-white">
                {employee.sex === "female" ? (
                  <Venus className="h-10 w-10" />
                ) : employee.sex === "male" ? (
                  <Mars className="h-10 w-10" />
                ) : (
                  employee.f_name?.[0]?.toUpperCase() || "" // Default fallback
                )}
              </AvatarFallback>
            </Avatar>
            <div className="text-center sm:text-left">
              <h1 className="text-3xl font-bold text-white">
                {ucwords(
                  employee.f_name +
                    " " +
                    employee.m_name +
                    " " +
                    employee.l_name
                )}
              </h1>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                {employee.user?.email_verified_at !== undefined ? (
                  <div className="flex max-h-5 items-center gap-2">
                    <Badge>
                      <BadgeCheck data-icon="inline-start" />
                    </Badge>
                    <p className="text-sm font-medium">Verified</p>
                  </div>
                ) : (
                  <div>
                    <Button
                      variant="outline"
                      className="cursor-pointer"
                      onClick={handleSendEmailVerification}
                      disabled={loading}
                    >
                      {loading ? (
                        <div className="flex items-center gap-2">
                          <Loader2 className="animate-spin" />
                          Sending Email
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Send />
                          Send Verification Email
                        </div>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <CardContent className="space-y-6 p-8">
          {/* Quick Info */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Email
                </p>
                <p className="truncate text-sm">
                  {employee.user?.email || "N/A"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Contact
                </p>
                <p className="truncate text-sm">
                  {employee.contact_number || "N/A"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
              <MapPin className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Address
                </p>
                <p className="truncate text-sm">{employee.address || "N/A"}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Detailed Information */}
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <User className="h-5 w-5" />
              Personal Information
            </h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  First Name
                </Label>
                <Input
                  value={employee.f_name}
                  readOnly
                  className="bg-muted/30"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Middle Name
                </Label>
                <Input
                  value={employee.m_name || "—"}
                  readOnly
                  className="bg-muted/30"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Last Name
                </Label>
                <Input
                  value={employee.l_name}
                  readOnly
                  className="bg-muted/30"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Sex</Label>
                <Input value={employee.sex} readOnly className="bg-muted/30" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Date of Birth
                </Label>
                <Input value={employee.dob} readOnly className="bg-muted/30" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Civil Status
                </Label>
                <Input
                  value={employee.civil_status}
                  readOnly
                  className="bg-muted/30"
                />
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Briefcase className="h-5 w-5" />
              Employment Details
            </h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  <Hash className="mr-1 inline h-3 w-3" />
                  Employee Code
                </Label>
                <Input
                  value={employee.code}
                  readOnly
                  className="bg-muted/30 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  <Clock className="mr-1 inline h-3 w-3" />
                  Status
                </Label>
                <Input
                  value={employee.status}
                  readOnly
                  className="bg-muted/30"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  <Briefcase className="mr-1 inline h-3 w-3" />
                  Employment Status
                </Label>
                <Input
                  value={employee.employment_status}
                  readOnly
                  className="bg-muted/30"
                />
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <MapPin className="h-5 w-5" />
              Contact & Address
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Contact Number
                </Label>
                <Input
                  value={employee.contact_number || "—"}
                  readOnly
                  className="bg-muted/30"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Email Address
                </Label>
                <Input
                  value={employee.user?.email || "—"}
                  readOnly
                  className="bg-muted/30"
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs text-muted-foreground">
                  Complete Address
                </Label>
                <Input
                  value={employee.address || "—"}
                  readOnly
                  className="bg-muted/30"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default EmployeeProfile
