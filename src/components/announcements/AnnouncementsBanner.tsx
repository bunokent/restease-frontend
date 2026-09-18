import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  Megaphone,
  Gift,
  RefreshCw,
  Calendar as CalendarIcon,
  Pin,
  X,
  ArrowRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getActiveAnnouncements } from "@/services/announcement.service"
import type { Announcement } from "@/types/announcement"
import { cn } from "@/lib/utils"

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
    "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20",
  event:
    "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
} as const

interface Props {
  limit?: number
  className?: string
}

export default function AnnouncementsBanner({ limit = 3, className }: Props) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [dismissed, setDismissed] = useState<Set<number | string>>(new Set())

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

  const visible = announcements.filter((a) => !dismissed.has(a.id))

  // Show skeleton while loading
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

  // Hide completely if no announcements
  if (visible.length === 0) return null

  return (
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
            {/* <Badge variant="secondary" className="mb-3">
              Latest Updates
            </Badge> */}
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
            {visible.map((announcement, index) => {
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
                    className={cn(
                      "group relative h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-xl",
                      announcement.is_pinned &&
                        "border-primary/30 bg-primary/[0.02]"
                    )}
                  >
                    {/* Dismiss button
                    <button
                      onClick={() =>
                        setDismissed((prev) =>
                          new Set(prev).add(announcement.id)
                        )
                      }
                      className="absolute top-3 right-3 rounded-full p-1 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted"
                      aria-label="Dismiss announcement"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button> */}

                    <CardContent className="pt-6">
                      {/* Type badge + Pinned indicator */}
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <div
                          className={cn(
                            "flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                            colorClass
                          )}
                        >
                          <Icon className="h-3 w-3" />
                          {announcement.type_label ?? announcement.type}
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
                        {new Date(announcement.publish_date).toLocaleDateString(
                          "en-US",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }
                        )}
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
  )
}
