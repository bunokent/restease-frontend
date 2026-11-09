import { useNavigate } from "react-router-dom"
import {
  ArchiveX,
  ArrowLeft,
  Award,
  BadgeCheck,
  Briefcase,
  Clock,
  GraduationCap,
  IdCard,
  MapPin,
  User,
  UserPlus,
  Users,
} from "lucide-react"
import type { ComponentType, ReactNode } from "react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"

/** Attainments that expose the program / field-of-study fields. */
const ATTAINMENTS_WITH_PROGRAM = ["Vocational", "College", "Post Graduate"]

const titleCaseName = (value?: string | null) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : ""

const humanize = (value?: string | null) =>
  value
    ? value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
    : "—"

const formatDate = (value?: string | null) => {
  if (!value) return "—"

  const datePart = value.slice(0, 10)
  const [year, month, day] = datePart.split("-").map(Number)

  if (!year || !month || !day) return value

  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
}

function Detail({
  label,
  value,
  mono,
  className,
}: {
  label: string
  value?: ReactNode
  mono?: boolean
  className?: string
}) {
  const display =
    value === null || value === undefined || value === "" ? "—" : value

  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 break-words text-sm text-foreground",
          mono && "font-mono"
        )}
      >
        {display}
      </p>
    </div>
  )
}

function Section({
  title,
  icon: Icon,
  count,
  children,
}: {
  title: string
  icon: ComponentType<{ className?: string }>
  count?: number
  children: ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-3">
        <Icon className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold">{title}</h2>
        {typeof count === "number" && count > 0 && (
          <span className="ml-auto rounded-full bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {count}
          </span>
        )}
      </div>
      <div className="p-4">{children}</div>
    </section>
  )
}

function EmptyState({
  icon: Icon,
  message,
}: {
  icon: ComponentType<{ className?: string }>
  message: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-7 text-center">
      <Icon className="mb-2 h-6 w-6 text-muted-foreground/50" />
      <p className="text-xs text-muted-foreground">{message}</p>
    </div>
  )
}

/**
 * View-only, mobile-first profile for the signed-in employee.
 * Intentionally independent from the HR `EmployeeProfile` layout.
 */
const MyProfile = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const header = (
    <header className="sticky top-0 z-20 flex items-center gap-2 border-b bg-background/95 px-2 py-2 backdrop-blur">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => navigate(-1)}
        aria-label="Go back"
      >
        <ArrowLeft className="h-5 w-5" />
      </Button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-semibold leading-tight">
          My Profile
        </h1>
        <p className="text-[11px] text-muted-foreground">
          View your employee information
        </p>
      </div>
      <span className="mr-2 rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
        View only
      </span>
    </header>
  )

  if (!user?.employee) {
    return (
      <div className="min-h-screen bg-background">
        {header}
        <div className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ArchiveX className="h-8 w-8" />
          </div>
          <p className="text-lg font-semibold">Profile not available</p>
          <p className="mt-1 text-sm text-muted-foreground">
            No employee record is linked to your account.
          </p>
        </div>
      </div>
    )
  }

  const employee = user.employee
  const education = employee.educational_background
  const certificates = employee.certificates ?? []
  const licenses = employee.licenses ?? []
  const referrals = employee.referrals ?? []

  const fullName = [employee.f_name, employee.m_name, employee.l_name]
    .filter(Boolean)
    .map((part) => titleCaseName(part))
    .join(" ")

  const initials =
    `${employee.f_name?.[0] ?? ""}${employee.l_name?.[0] ?? ""}`.toUpperCase()

  const roleLabel = user.active_role_display || humanize(user.active_role)

  return (
    <div className="min-h-screen bg-background">
      {header}

      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-24 pt-4">
        {/* Identity hero */}
        <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-background p-4">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/20 blur-3xl"
          />

          <div className="relative flex items-center gap-4">
            <Avatar className="h-16 w-16 shrink-0 border-2 border-primary/20 shadow-sm">
              <AvatarFallback className="bg-primary/10 text-lg font-bold uppercase text-primary">
                {initials || <Users className="h-7 w-7" />}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
                {fullName || "Unnamed employee"}
              </h2>
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                {employee.code || "No employee code"}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                  {roleLabel}
                </span>

                {user.email_verified_at ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2.5 py-0.5 text-[10px] font-medium text-green-600 dark:text-green-400">
                    <BadgeCheck className="h-3 w-3" />
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                    <Clock className="h-3 w-3" />
                    Unverified
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        <Section title="Personal Information" icon={User}>
          <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
            <Detail label="First name" value={titleCaseName(employee.f_name)} />
            <Detail
              label="Middle name"
              value={titleCaseName(employee.m_name)}
            />
            <Detail label="Last name" value={titleCaseName(employee.l_name)} />
            <Detail label="Sex" value={humanize(employee.sex)} />
            <Detail label="Date of birth" value={formatDate(employee.dob)} />
            <Detail
              label="Civil status"
              value={humanize(employee.civil_status)}
            />
          </div>
        </Section>

        <Section title="Employment Details" icon={Briefcase}>
          <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
            <Detail label="Employee code" value={employee.code} mono />
            <Detail
              label="Employment status"
              value={humanize(employee.employment_status)}
            />
          </div>
        </Section>

        <Section title="Contact & Address" icon={MapPin}>
          <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
            <Detail label="Contact number" value={employee.contact_number} />
            <Detail label="Email address" value={user.email} />
            <Detail
              label="Complete address"
              value={employee.address}
              className="sm:col-span-2"
            />
          </div>
        </Section>

        <Section title="Educational Background" icon={GraduationCap}>
          {!education ? (
            <EmptyState
              icon={GraduationCap}
              message="No educational background recorded."
            />
          ) : (
            <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
              <Detail
                label="Highest attainment"
                value={humanize(education.highest_attainment)}
              />

              {ATTAINMENTS_WITH_PROGRAM.includes(
                education.highest_attainment
              ) && (
                <Detail
                  label={
                    education.highest_attainment === "Vocational"
                      ? "Certificate / diploma"
                      : "Degree / program"
                  }
                  value={education.degree_or_program}
                />
              )}

              {education.highest_attainment === "Senior High School" && (
                <Detail label="Strand / track" value={education.strand} />
              )}

              {ATTAINMENTS_WITH_PROGRAM.includes(
                education.highest_attainment
              ) && (
                <Detail
                  label={
                    education.highest_attainment === "Vocational"
                      ? "Specialization"
                      : "Field of study"
                  }
                  value={education.field_of_study}
                />
              )}

              {education.highest_attainment !== "None" && (
                <>
                  <Detail label="Institution" value={education.institution} />
                  <Detail label="Start year" value={education.start_year} />
                  <Detail label="End year" value={education.end_year} />
                  <Detail
                    label="Honors"
                    value={education.honors}
                    className="sm:col-span-2"
                  />
                </>
              )}
            </div>
          )}
        </Section>

        <Section
          title="Certificates"
          icon={Award}
          count={certificates.length}
        >
          {certificates.length === 0 ? (
            <EmptyState icon={Award} message="No certificates recorded." />
          ) : (
            <div className="space-y-3">
              {certificates.map((cert, index) => (
                <div
                  key={cert.id ?? index}
                  className="rounded-lg border bg-muted/20 p-3"
                >
                  <p className="break-words text-sm font-semibold">
                    {cert.certificate_name || "Untitled certificate"}
                  </p>

                  <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                    <Detail
                      label="Issuing organization"
                      value={cert.issuing_organization}
                    />
                    <Detail
                      label="Credential ID"
                      value={cert.credential_id}
                      mono
                    />
                    <Detail
                      label="Date issued"
                      value={formatDate(cert.date_issued)}
                    />
                    <Detail
                      label="Expiry date"
                      value={formatDate(cert.expiry_date)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="Licenses" icon={IdCard} count={licenses.length}>
          {licenses.length === 0 ? (
            <EmptyState icon={IdCard} message="No licenses recorded." />
          ) : (
            <div className="space-y-3">
              {licenses.map((license, index) => (
                <div
                  key={license.id ?? index}
                  className="rounded-lg border bg-muted/20 p-3"
                >
                  <p className="break-words text-sm font-semibold">
                    {license.license_name || "Untitled license"}
                  </p>

                  <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                    <Detail
                      label="Issuing authority"
                      value={license.issuing_authority}
                    />
                    <Detail
                      label="License number"
                      value={license.license_number}
                      mono
                    />
                    <Detail label="Status" value={humanize(license.status)} />
                    <Detail
                      label="Date issued"
                      value={formatDate(license.date_issued)}
                    />
                    <Detail
                      label="Expiry date"
                      value={formatDate(license.expiry_date)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="Referrals" icon={UserPlus} count={referrals.length}>
          {referrals.length === 0 ? (
            <EmptyState icon={UserPlus} message="No referrals recorded." />
          ) : (
            <div className="space-y-3">
              {referrals.map((referral, index) => {
                const referred = referral.referred_employee
                const referredName = referred
                  ? `${referred.l_name}, ${referred.f_name}${
                      referred.m_name ? ` ${referred.m_name}` : ""
                    }`
                  : ""
                const isInternal = referral.type === "internal"

                return (
                  <div
                    key={referral.id ?? index}
                    className="rounded-lg border bg-muted/20 p-3"
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                          isInternal
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {isInternal ? "Internal" : "External"}
                      </span>
                      <p className="truncate text-sm font-semibold">
                        {isInternal
                          ? referredName || "Referral"
                          : referral.referral_name || "Referral"}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                      {isInternal ? (
                        <>
                          <Detail
                            label="Referred employee"
                            value={referredName}
                          />
                          <Detail
                            label="Employee code"
                            value={referred?.code}
                            mono
                          />
                        </>
                      ) : (
                        <>
                          <Detail
                            label="Referral name"
                            value={referral.referral_name}
                          />
                          <Detail
                            label="Contact number"
                            value={referral.referral_contact_number}
                          />
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Section>
      </div>
    </div>
  )
}

export default MyProfile
