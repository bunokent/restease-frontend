import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ChevronRight,
  FileText,
  HelpCircle,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  MonitorSmartphone,
  Moon,
  Phone,
  Star,
  Sun,
  User,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/theme-provider"
import { useAuth } from "@/contexts/AuthContext"
import { logout } from "@/services/auth.service"
import ChangePasswordDialog from "@/components/auth/ChangePasswordDialog"
import { ProfileDialog } from "@/components/client/ProfileDialog"
import { ReviewDialog } from "@/components/client/ReviewDialog"
import { toast } from "sonner"

type InfoDialog = "help" | "contact" | "terms" | null

const FAQS = [
  {
    id: 1,
    question: "How do I view my active packages?",
    answer:
      "Open the Packages tab from the bottom navigation. All of your active plans, their schedules, and inclusions are listed there.",
  },
  {
    id: 2,
    question: "How can I make a payment?",
    answer:
      "Go to Invoices, choose the statement you want to settle, and follow the payment instructions in the detail view.",
  },
  {
    id: 3,
    question: "What payment methods are accepted?",
    answer:
      "We accept GCash, credit/debit cards, cash, and bank transfers. Accepted options are shown on each invoice.",
  },
  {
    id: 4,
    question: "How do I update my profile information?",
    answer:
      "Open Settings and choose Profile Information to review the details on record. Contact support if anything needs to be corrected.",
  },
  {
    id: 5,
    question: "What should I do if I forgot my password?",
    answer:
      "Use “Forgot password?” on the login screen. You will receive instructions on how to reset it via email.",
  },
  {
    id: 6,
    question: "How can I contact support?",
    answer:
      "Open Settings → Contact Support. Our team is available 24/7 by phone, email, and live chat.",
  },
]

const TERMS = [
  {
    title: "1. Acceptance of Terms",
    content:
      "By using the St. William Funeral Home Client Portal, you agree to be bound by these Terms and Conditions. If you do not agree to these terms, please do not use our services.",
  },
  {
    title: "2. Account Registration",
    content:
      "You must create an account to access our services. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.",
  },
  {
    title: "3. Service Packages",
    content:
      "All service packages are subject to availability. Prices and inclusions may change without prior notice. Once a package is purchased, it is non-refundable except as required by law.",
  },
  {
    title: "4. Payment Terms",
    content:
      "Payments must be made in accordance with the agreed payment schedule. Late payments may result in service suspension. All payments are processed securely through our payment partners.",
  },
  {
    title: "5. User Responsibilities",
    content:
      "You agree to provide accurate information, use the services lawfully, and not to share your account with others. You are responsible for any content you submit through the portal.",
  },
  {
    title: "6. Privacy Policy",
    content:
      "Your privacy is important to us. We collect and process your data in accordance with our Privacy Policy. We do not share your personal information with third parties without your consent.",
  },
  {
    title: "7. Limitation of Liability",
    content:
      "St. William Funeral Home shall not be liable for any indirect, incidental, or consequential damages arising from the use of our services. Our liability is limited to the amount paid for the service.",
  },
  {
    title: "8. Termination",
    content:
      "We reserve the right to terminate or suspend your account if you violate these terms. You may also terminate your account by contacting our support team.",
  },
  {
    title: "9. Changes to Terms",
    content:
      "We may update these terms from time to time. You will be notified of any significant changes. Continued use of our services constitutes acceptance of the updated terms.",
  },
  {
    title: "10. Contact Information",
    content:
      "For questions about these terms, please contact us at support@stwilliam.com or +63 912 345 6789.",
  },
]

interface SettingsRowProps {
  icon: React.ElementType
  label: string
  hint: string
  onClick: () => void
  isLast?: boolean
}

function SettingsRow({
  icon: Icon,
  label,
  hint,
  onClick,
  isLast,
}: SettingsRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none",
        !isLast && "border-b border-border/60"
      )}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
        <Icon className="h-[18px] w-[18px] text-primary" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-card-foreground">
          {label}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {hint}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 ml-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </p>
  )
}

/**
 * Client settings page. Mirrors the mobile client settings screen concept:
 * appearance/theme picker, account & support actions, and logout — all
 * reachable on a phone without extra routes.
 */
export default function ClientSettings() {
  const { theme, setTheme } = useTheme()
  const { user, setUser } = useAuth()
  const navigate = useNavigate()

  const [profileOpen, setProfileOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [infoDialog, setInfoDialog] = useState<InfoDialog>(null)
  const [logoutOpen, setLogoutOpen] = useState(false)

  const isDark = theme === "dark"

  const handleLogout = async () => {
    setLogoutOpen(false)
    try {
      await logout()
      setUser(null)
      navigate("/auth/login")
    } catch {
      toast.error("Logout failed. Please try again.")
    }
  }

  const displayName =
    [user?.client?.f_name, user?.client?.l_name].filter(Boolean).join(" ") ||
    "Client"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Manage your preferences and account
        </p>
      </div>

      {/* Account summary */}
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
          {(user?.client?.f_name?.charAt(0) || "C").toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">
            {displayName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {user?.email}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setProfileOpen(true)}
        >
          View
        </Button>
      </div>

      {/* Appearance */}
      <section>
        <SectionLabel>Appearance</SectionLabel>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
              {isDark ? (
                <Moon className="h-[18px] w-[18px] text-primary" />
              ) : (
                <Sun className="h-[18px] w-[18px] text-primary" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-card-foreground">Theme</p>
              <p className="text-xs text-muted-foreground">
                Matches your device by default
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
            {[
              {
                value: "system" as const,
                label: "System",
                icon: MonitorSmartphone,
              },
              { value: "light" as const, label: "Light", icon: Sun },
              { value: "dark" as const, label: "Dark", icon: Moon },
            ].map((option) => {
              const selected = theme === option.value
              const Icon = option.icon
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTheme(option.value)}
                  aria-pressed={selected}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors",
                    selected
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{option.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Account */}
      <section>
        <SectionLabel>Account</SectionLabel>
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <SettingsRow
            icon={User}
            label="Profile Information"
            hint="Personal details"
            onClick={() => setProfileOpen(true)}
          />
          <SettingsRow
            icon={Lock}
            label="Change Password"
            hint="Update your login"
            onClick={() => setPasswordOpen(true)}
            isLast
          />
        </div>
      </section>

      {/* Support */}
      <section>
        <SectionLabel>Support</SectionLabel>
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <SettingsRow
            icon={Star}
            label="Rate our service"
            hint="Share your feedback"
            onClick={() => setReviewOpen(true)}
          />
          <SettingsRow
            icon={HelpCircle}
            label="Help Center"
            hint="FAQs and guides"
            onClick={() => setInfoDialog("help")}
          />
          <SettingsRow
            icon={MessageCircle}
            label="Contact Support"
            hint="We usually reply fast"
            onClick={() => setInfoDialog("contact")}
          />
          <SettingsRow
            icon={FileText}
            label="Terms & Conditions"
            hint="Our service agreement"
            onClick={() => setInfoDialog("terms")}
            isLast
          />
        </div>
      </section>

      {/* Logout */}
      <button
        type="button"
        onClick={() => setLogoutOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-destructive/25 bg-destructive/10 p-4 font-semibold text-destructive transition-colors hover:bg-destructive/15"
      >
        <LogOut className="h-[18px] w-[18px]" />
        <span>Logout</span>
      </button>

      {/* Dialogs */}
      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />
      <ChangePasswordDialog open={passwordOpen} setOpen={setPasswordOpen} />
      <ReviewDialog open={reviewOpen} onOpenChange={setReviewOpen} />

      {/* Logout confirmation */}
      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-sm p-5 sm:max-w-sm">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
              <LogOut className="h-7 w-7 text-destructive" />
            </div>
            <DialogTitle className="text-lg font-bold tracking-tight">
              Logout
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Are you sure you want to logout? You will need to login again to
              access your account.
            </DialogDescription>
          </div>
          <Separator className="my-5" />
          <div className="flex flex-col gap-2.5">
            <Button
              onClick={handleLogout}
              variant="destructive"
              className="h-11 w-full rounded-xl font-semibold"
            >
              Logout
            </Button>
            <Button
              onClick={() => setLogoutOpen(false)}
              variant="outline"
              className="h-11 w-full rounded-xl"
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Help center */}
      <InfoDialog
        open={infoDialog === "help"}
        onOpenChange={(open) => !open && setInfoDialog(null)}
        title="Help center"
        description="Find answers to common questions"
      >
        <Accordion className="w-full">
          {FAQS.map((faq) => (
            <AccordionItem key={faq.id} value={String(faq.id)}>
              <AccordionTrigger className="py-3 text-sm font-medium">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="pb-3 text-sm leading-relaxed text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </InfoDialog>

      {/* Contact support */}
      <InfoDialog
        open={infoDialog === "contact"}
        onOpenChange={(open) => !open && setInfoDialog(null)}
        title="Contact support"
        description="We're here to help you 24/7"
      >
        <div className="space-y-2.5">
          <ContactChannel
            icon={Phone}
            label="Call us"
            detail="+63 912 345 6789"
            href="tel:+639123456789"
          />
          <ContactChannel
            icon={Mail}
            label="Email us"
            detail="support@stwilliam.com"
            href="mailto:support@stwilliam.com"
          />
          <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <MessageCircle className="h-5 w-5 text-primary" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Live chat</p>
              <p className="text-xs text-muted-foreground">Available 24/7</p>
            </div>
          </div>
        </div>
      </InfoDialog>

      {/* Terms */}
      <InfoDialog
        open={infoDialog === "terms"}
        onOpenChange={(open) => !open && setInfoDialog(null)}
        title="Terms & conditions"
        description="Last updated: September 8, 2026"
        size="lg"
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          Welcome to the St. William Funeral Home Client Portal. By using our
          services, you agree to comply with and be bound by the following terms
          and conditions.
        </p>
        <div className="mt-5 space-y-4">
          {TERMS.map((section, index) => (
            <div
              key={section.title}
              className={cn(
                index !== TERMS.length - 1 && "border-b border-border pb-4"
              )}
            >
              <h4 className="mb-1 text-sm font-bold tracking-tight text-card-foreground">
                {section.title}
              </h4>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {section.content}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-start gap-2 rounded-xl bg-primary/10 p-3">
          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-xs leading-relaxed text-foreground">
            By continuing to use our services, you acknowledge that you have
            read, understood, and agree to these Terms and Conditions.
          </p>
        </div>
      </InfoDialog>
    </div>
  )
}

function ContactChannel({
  icon: Icon,
  label,
  detail,
  href,
}: {
  icon: React.ElementType
  label: string
  detail: string
  href: string
}) {
  return (
    <a
      href={href}
      className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3 transition-colors hover:bg-muted"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
        <Icon className="h-5 w-5 text-primary" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="truncate text-xs text-muted-foreground">{detail}</p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </a>
  )
}

function InfoDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  size = "md",
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  size?: "md" | "lg"
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-y-auto p-0",
          size === "lg" ? "max-w-lg sm:max-w-lg" : "max-w-md sm:max-w-md"
        )}
      >
        <DialogHeader className="border-b border-border/60 p-5 pr-12 text-left">
          <DialogTitle className="text-lg font-bold tracking-tight">
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription className="text-sm text-muted-foreground">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="p-5">{children}</div>

        <div className="border-t border-border/60 p-4 sm:p-5">
          <Button
            onClick={() => onOpenChange(false)}
            className="h-11 w-full rounded-xl"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
