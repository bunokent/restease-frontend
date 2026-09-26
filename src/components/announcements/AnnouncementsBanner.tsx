import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  Megaphone,
  Gift,
  RefreshCw,
  Calendar as CalendarIcon,
  Pin,
  ArrowRight,
  Clock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { getActiveAnnouncements } from "@/services/announcement.service"
import type { Announcement } from "@/types/announcement"
import { cn } from "@/lib/utils"

/* ─────────────────────────────────────────────
   Config
   ───────────────────────────────────────────── */

const TYPE_ICONS = {
  general: Megaphone,
  special_offer: Gift,
  update: RefreshCw,
  event: CalendarIcon,
} as const

const TYPE_COLORS = {
  general: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  special_offer:
    "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  update:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  event:
    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
} as const

const TYPE_LABELS: Record<string, string> = {
  general: "General",
  special_offer: "Special Offer",
  update: "Update",
  event: "Event",
}

/* ─────────────────────────────────────────────
   Date helpers
   ───────────────────────────────────────────── */

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })

const formatDateTime = (date: string) =>
  new Date(date).toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

const formatRelative = (date: string) => {
  const now = new Date()
  const target = new Date(date)
  const diffMs = target.getTime() - now.getTime()
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return "Today"
  if (diffDays === 1) return "Tomorrow"
  if (diffDays === -1) return "Yesterday"
  if (diffDays > 1 && diffDays <= 7) return `In ${diffDays} days`
  if (diffDays < -1 && diffDays >= -7) return `${Math.abs(diffDays)} days ago`
  return formatDate(date)
}

/* ─────────────────────────────────────────────
   Props
   ───────────────────────────────────────────── */

interface Props {
  limit?: number
  className?: string
}

/* ─────────────────────────────────────────────
   Component
   ───────────────────────────────────────────── */

export default function AnnouncementsBanner({ limit = 3, className }: Props) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)

  const [selected, setSelected] = useState<Announcement | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  /* ─────────── Fetch ─────────── */

  useEffect(() => {
    const load = async () => {
      try {
        const response = await getActiveAnnouncements()
        const list = response?.data?.announcements ?? []

        // Sort: pinned first, then newest
        const sorted = [...list].sort((a, b) => {
          if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
          return (
            new Date(b.publish_date).getTime() -
            new Date(a.publish_date).getTime()
          )
        })

        setAnnouncements(sorted.slice(0, limit))
      } catch (error) {
        console.error("Failed to load announcements:", error)
        setAnnouncements([])
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [limit])

  const openDetails = (announcement: Announcement) => {
    setSelected(announcement)
    setModalOpen(true)
  }

  /* ─────────── Loading ─────────── */

  if (loading) {
    return (
      <section className={cn("bg-muted/30 py-16 sm:py-20", className)}>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <Skeleton className="mx-auto mb-3 h-6 w-24" />
            <Skeleton className="mx-auto h-8 w-64" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-40 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </section>
    )
  }

  /* ─────────── Empty ─────────── */

  if (announcements.length === 0) return null

  /* ─────────── Render ─────────── */

  return (
    <>
      <section className={cn("relative bg-muted/30 py-16 sm:py-20", className)}>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-10 flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left"
          >
            <div>
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl md:text-4xl">
                Announcements
              </h2>
            </div>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="shrink-0 whitespace-nowrap"
            >
              <Link
                to="/announcements"
                className="inline-flex items-center gap-2"
              >
                View All
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </motion.div>

          {/* Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {announcements.map((announcement, index) => {
                const Icon = TYPE_ICONS[announcement.type] ?? Megaphone
                const colorClass =
                  TYPE_COLORS[announcement.type] ?? TYPE_COLORS.general

                return (
                  <motion.div
                    key={announcement.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card
                      onClick={() => openDetails(announcement)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          openDetails(announcement)
                        }
                      }}
                      className={cn(
                        "group relative h-full cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none",
                        announcement.is_pinned &&
                          "border-primary/30 bg-primary/[0.02]"
                      )}
                    >
                      <CardContent className="pt-6">
                        {/* Type badge + Pinned */}
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <div
                            className={cn(
                              "flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                              colorClass
                            )}
                          >
                            <Icon className="h-3 w-3" />
                            {announcement.type_label ??
                              TYPE_LABELS[announcement.type] ??
                              announcement.type}
                          </div>

                          {announcement.is_pinned && (
                            <Badge
                              variant="default"
                              className="h-5 gap-1 px-2 text-[10px]"
                            >
                              <Pin className="h-2.5 w-2.5" />
                              Pinned
                            </Badge>
                          )}

                          {announcement.is_global && (
                            <Badge
                              variant="outline"
                              className="h-5 px-2 text-[10px] text-muted-foreground"
                            >
                              Everyone
                            </Badge>
                          )}
                        </div>

                        {/* Title */}
                        <h3 className="mb-2 line-clamp-2 text-lg leading-tight font-semibold text-foreground">
                          {announcement.title}
                        </h3>

                        {/* Content */}
                        <p className="line-clamp-3 text-sm text-muted-foreground">
                          {announcement.content}
                        </p>

                        {/* Date */}
                        <p className="mt-4 text-xs text-muted-foreground">
                          {formatDate(announcement.publish_date)}
                        </p>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ─────────── Detail Modal ─────────── */}
      <AnnouncementDetailDialog
        announcement={selected}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </>
  )
}

/* ─────────────────────────────────────────────
   Detail Modal
   ───────────────────────────────────────────── */

interface AnnouncementDetailDialogProps {
  announcement: Announcement | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const AnnouncementDetailDialog = ({
  announcement,
  open,
  onOpenChange,
}: AnnouncementDetailDialogProps) => {
  if (!announcement) return null

  const Icon = TYPE_ICONS[announcement.type] ?? Megaphone
  const colorClass = TYPE_COLORS[announcement.type] ?? TYPE_COLORS.general

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={[
          "w-full sm:max-w-2xl",
          "max-h-[90vh]",
          "grid grid-rows-[auto_1fr_auto]",
          "gap-0 overflow-hidden p-0",
        ].join(" ")}
      >
        {/* Header */}
        <DialogHeader className="border-b px-6 py-5">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border",
                colorClass
              )}
            >
              <Icon className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn("h-5 px-2 text-[10px]", colorClass)}
                >
                  {announcement.type_label ??
                    TYPE_LABELS[announcement.type] ??
                    announcement.type}
                </Badge>

                {announcement.is_pinned && (
                  <Badge className="h-5 gap-1 bg-primary px-2 text-[10px] text-primary-foreground">
                    <Pin className="h-2.5 w-2.5" />
                    Pinned
                  </Badge>
                )}

                {announcement.is_global && (
                  <Badge
                    variant="outline"
                    className="h-5 px-2 text-[10px] text-muted-foreground"
                  >
                    Everyone
                  </Badge>
                )}
              </div>

              <DialogTitle className="text-xl leading-tight">
                {announcement.title}
              </DialogTitle>
            </div>
          </div>
        </DialogHeader>

        {/* Body */}
        <ScrollArea className="min-h-0">
          <div className="space-y-6 px-6 py-6">
            {/* Full content */}
            <div>
              <DialogDescription className="sr-only">
                {announcement.title}
              </DialogDescription>
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                {announcement.content}
              </p>
            </div>

            <Separator />

            {/* Meta */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  Published
                </p>
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                  <span>{formatDateTime(announcement.publish_date)}</span>
                </div>
              </div>

              {announcement.expiry_date && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    Expires
                  </p>
                  <div className="flex items-center gap-2 text-sm text-foreground">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {formatDateTime(announcement.expiry_date)}
                      <span className="ml-2 text-xs text-muted-foreground">
                        ({formatRelative(announcement.expiry_date)})
                      </span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </ScrollArea>

        {/* Footer */}
        <DialogFooter className="border-t bg-muted/30 px-6 py-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button asChild>
            <Link
              to="/announcements"
              className="inline-flex items-center gap-2 whitespace-nowrap"
            >
              View All Announcements
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
