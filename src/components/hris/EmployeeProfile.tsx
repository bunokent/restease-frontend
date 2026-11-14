import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Separator } from "@/components/ui/separator.tsx"
import { Card, CardContent } from "@/components/ui/card.tsx"
import { Avatar, AvatarFallback } from "@/components/ui/avatar.tsx"
import {
  Briefcase,
  Clock,
  Hash,
  Mail,
  MapPin,
  Phone,
  User,
  Send,
  Loader2,
  Users,
  CheckCircle2,
  GraduationCap,
  Award,
  IdCard,
  UserPlus,
  Signature,
} from "lucide-react"

import { Button } from "@/components/ui/button.tsx"
import { toast } from "sonner"
import { sendEmailVerification } from "@/services/auth.service.ts"
import { useState } from "react"
import type { Employee } from "@/types/hris.type.ts"
import { cn } from "@/lib/utils"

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

  const fullName = [employee.f_name, employee.m_name, employee.l_name]
    .filter(Boolean)
    .map(
      (part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
    )
    .join(" ")

  const isVerified = employee.user?.email_verified_at

  const initials =
    (employee.f_name?.[0] || "") + (employee.l_name?.[0] || "")

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      {/* Hero header — profile identity + stats */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <Avatar className="h-20 w-20 shrink-0 border-2 border-primary/20 text-xl font-semibold shadow-md">
              <AvatarFallback className="bg-primary/10 text-primary uppercase font-bold">
                {initials || <Users className="h-8 w-8" />}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1.5">
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                {fullName}
              </h1>
              <p className="font-mono text-xs text-muted-foreground">
                Code: {employee.code}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {isVerified ? (
              <div className="flex items-center gap-1.5 rounded-full bg-green-500/10 px-4 py-2 text-sm font-medium text-green-600 dark:text-green-400 border border-green-500/20">
                <CheckCircle2 className="h-4 w-4" />
                Verified Account
              </div>
            ) : (
              <Button
                variant="outline"
                className="cursor-pointer gap-2"
                onClick={handleSendEmailVerification}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Send Verification Email
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Quick Info Strip */}
        <div className="relative mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3">
          <Stat
            label="Email"
            value={employee.user?.email || "N/A"}
            icon={Mail}
          />
          <Stat
            label="Contact Number"
            value={employee.contact_number || "N/A"}
            icon={Phone}
          />
          <Stat
            label="Employment Status"
            value={employee.employment_status || "N/A"}
            icon={Clock}
          />
        </div>
      </div>

      {/* Profile Details Card */}
      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="space-y-6 p-8">
          {/* Detailed Information */}
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <User className="h-5 w-5 text-primary" />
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
              <Signature className="h-5 w-5 text-primary" />
              Signature
            </h3>
            {employee.signature ? (
              <div className="flex items-center justify-center rounded-lg border bg-muted/30 p-4">
                <img
                  src={employee.signature}
                  alt={`${fullName} signature`}
                  className="h-28 max-w-full rounded-md bg-white object-contain p-2"
                />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No signature on file.
              </p>
            )}
          </div>

          <Separator />

          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Briefcase className="h-5 w-5 text-primary" />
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
              <MapPin className="h-5 w-5 text-primary" />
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

          <Separator />

          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <GraduationCap className="h-5 w-5 text-primary" />
              Educational Background
            </h3>
            {!employee.educational_background ? (
              <p className="text-sm text-muted-foreground">No educational background recorded.</p>
            ) : (
              <div className="rounded-lg border p-4">
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Highest Attainment</Label>
                    <Input
                      value={employee.educational_background.highest_attainment || "—"}
                      readOnly
                      className="bg-muted/30"
                    />
                  </div>
                  {["Vocational", "College", "Post Graduate"].includes(employee.educational_background.highest_attainment) && (
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        {employee.educational_background.highest_attainment === "Vocational" ? "Certificate / Diploma" : "Degree / Program"}
                      </Label>
                      <Input
                        value={employee.educational_background.degree_or_program || "—"}
                        readOnly
                        className="bg-muted/30"
                      />
                    </div>
                  )}
                  {employee.educational_background.highest_attainment === "Senior High School" && (
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Strand / Track</Label>
                      <Input
                        value={employee.educational_background.strand || "—"}
                        readOnly
                        className="bg-muted/30"
                      />
                    </div>
                  )}
                  {["Vocational", "College", "Post Graduate"].includes(employee.educational_background.highest_attainment) && (
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        {employee.educational_background.highest_attainment === "Vocational" ? "Specialization" : "Field of Study"}
                      </Label>
                      <Input
                        value={employee.educational_background.field_of_study || "—"}
                        readOnly
                        className="bg-muted/30"
                      />
                    </div>
                  )}
                  {employee.educational_background.highest_attainment !== "None" && (
                    <>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Institution</Label>
                        <Input
                          value={employee.educational_background.institution || "—"}
                          readOnly
                          className="bg-muted/30"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Start Year</Label>
                        <Input
                          value={employee.educational_background.start_year ?? "—"}
                          readOnly
                          className="bg-muted/30"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">End Year</Label>
                        <Input
                          value={employee.educational_background.end_year ?? "—"}
                          readOnly
                          className="bg-muted/30"
                        />
                      </div>
                      <div className="space-y-1.5 md:col-span-2 lg:col-span-3">
                        <Label className="text-xs text-muted-foreground">Honors</Label>
                        <Input
                          value={employee.educational_background.honors || "—"}
                          readOnly
                          className="bg-muted/30"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <Separator />

          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Award className="h-5 w-5 text-primary" />
              Certificates
            </h3>
            {(employee.certificates ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No certificates recorded.</p>
            ) : (
              <div className="space-y-4">
                {(employee.certificates ?? []).map((cert, index) => (
                  <div key={cert.id ?? index} className="rounded-lg border p-4">
                    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Certificate Name</Label>
                        <Input value={cert.certificate_name || "—"} readOnly className="bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Issuing Organization</Label>
                        <Input value={cert.issuing_organization || "—"} readOnly className="bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Credential ID</Label>
                        <Input value={cert.credential_id || "—"} readOnly className="bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Date Issued</Label>
                        <Input value={cert.date_issued || "—"} readOnly className="bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Expiry Date</Label>
                        <Input value={cert.expiry_date || "—"} readOnly className="bg-muted/30" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Separator />

          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <IdCard className="h-5 w-5 text-primary" />
              Licenses
            </h3>
            {(employee.licenses ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No licenses recorded.</p>
            ) : (
              <div className="space-y-4">
                {(employee.licenses ?? []).map((license, index) => (
                  <div key={license.id ?? index} className="rounded-lg border p-4">
                    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">License Name</Label>
                        <Input value={license.license_name || "—"} readOnly className="bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Issuing Authority</Label>
                        <Input value={license.issuing_authority || "—"} readOnly className="bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">License Number</Label>
                        <Input value={license.license_number || "—"} readOnly className="bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Status</Label>
                        <Input value={license.status || "—"} readOnly className="bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Date Issued</Label>
                        <Input value={license.date_issued || "—"} readOnly className="bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Expiry Date</Label>
                        <Input value={license.expiry_date || "—"} readOnly className="bg-muted/30" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Separator />

          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <UserPlus className="h-5 w-5 text-primary" />
              Referrals
            </h3>
            {(employee.referrals ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No referrals recorded.
              </p>
            ) : (
              <div className="space-y-4">
                {(employee.referrals ?? []).map((referral, index) => {
                  const referred = referral.referred_employee
                  const referredName = referred
                    ? `${referred.l_name}, ${referred.f_name}${
                        referred.m_name ? ` ${referred.m_name}` : ""
                      }`
                    : "—"

                  return (
                    <div
                      key={referral.id ?? index}
                      className="rounded-lg border p-4"
                    >
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Referral Type
                          </Label>
                          <Input
                            value={
                              referral.type === "internal"
                                ? "Internal"
                                : "External"
                            }
                            readOnly
                            className="bg-muted/30"
                          />
                        </div>

                        {referral.type === "internal" ? (
                          <>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-muted-foreground">
                                Referred Employee
                              </Label>
                              <Input
                                value={referredName}
                                readOnly
                                className="bg-muted/30"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-muted-foreground">
                                Employee Code
                              </Label>
                              <Input
                                value={referred?.code || "—"}
                                readOnly
                                className="bg-muted/30"
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-muted-foreground">
                                Referral Name
                              </Label>
                              <Input
                                value={referral.referral_name || "—"}
                                readOnly
                                className="bg-muted/30"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-muted-foreground">
                                Contact Number
                              </Label>
                              <Input
                                value={referral.referral_contact_number || "—"}
                                readOnly
                                className="bg-muted/30"
                              />
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  valueClassName,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  valueClassName?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p
        className={cn(
          "truncate font-mono text-sm font-semibold tabular-nums",
          valueClassName
        )}
      >
        {value}
      </p>
    </div>
  )
}

export default EmployeeProfile
