import { useCallback, useEffect, useMemo, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Megaphone,
  Calendar as CalendarIcon,
  Pin,
  Search,
  X,
  ArrowLeft,
  AlertCircle,
  Clock,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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
import type { Announcement } from "@/types/announcement.type"
import { cn } from "@/lib/utils"
import { ANNOUNCEMENT_TYPE_CONFIG as TYPE_CONFIG } from "@/lib/announcement-types"

/* ─────────────────────────────────────────────
   Config
   ───────────────────────────────────────────── */

const TYPE_FILTERS = [
  { value: "all", label: "All" },
  { value: "general", label: "General" },
  { value: "special_offer", label: "Offers" },
  { value: "update", label: "Updates" },
  { value: "event", label: "Events" },
] as const

type TypeFilter = (typeof TYPE_FILTERS)[number]["value"]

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
   Page
   ───────────────────────────────────────────── */

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all")
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState<{
    current_page: number
    last_page: number
    per_page: number
    total: number
  } | null>(null)

  const [selected, setSelected] = useState<Announcement | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  /* ─────────── Fetch ─────────── */

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await getActiveAnnouncements({
        limit: 10,
        page,
      })
      const list = response?.data?.announcements ?? []

      const sorted = [...list].sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
        return (
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
        )
      })

      setAnnouncements(sorted)
      setMeta(response?.data?.meta ?? null)
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } }
      setError(
        error.response?.data?.message ?? "Failed to load announcements"
      )
      setAnnouncements([])
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    const loadInitial = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await getActiveAnnouncements({
          limit: 10,
          page,
        })
        const list = response?.data?.announcements ?? []

        const sorted = [...list].sort((a, b) => {
          if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
          return (
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
          )
        })

        setAnnouncements(sorted)
        setMeta(response?.data?.meta ?? null)
      } catch (err) {
        const error = err as { response?: { data?: { message?: string } } }
        setError(
          error.response?.data?.message ?? "Failed to load announcements"
        )
        setAnnouncements([])
      } finally {
        setLoading(false)
      }
    }

    void loadInitial()
  }, [page])

  /* ─────────── Filter ─────────── */

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    return announcements.filter((a) => {
      const matchesType = typeFilter === "all" || a.type === typeFilter
      const matchesSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q)

      return matchesType && matchesSearch
    })
  }, [announcements, search, typeFilter])

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: announcements.length }
    announcements.forEach((a) => {
      counts[a.type] = (counts[a.type] ?? 0) + 1
    })
    return counts
  }, [announcements])

  const pinnedCount = filtered.filter((a) => a.is_pinned).length

  const openDetails = (announcement: Announcement) => {
    setSelected(announcement)
    setModalOpen(true)
  }

  /* ─────────── Render ─────────── */

  return (
    <>
      <div className="min-h-screen bg-background">
        {/* Compact Header */}
        <div className="border-b bg-muted/20">
          <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <Button
              variant="ghost"
              size="sm"
              render={<Link to="/" />}
              className="mb-3 -ml-2 h-7 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={load}
              disabled={loading}
              aria-label="Refresh announcements"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
            >
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Announcements
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Latest news, updates, and events from St. William Funeral
                  Homes.
                </p>
              </div>

              {!loading && !error && announcements.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <Badge
                    variant="outline"
                    className="h-6 gap-1 px-2 text-[11px]"
                  >
                    <Megaphone className="h-3 w-3" />
                    {announcements.length} active
                  </Badge>
                  {pinnedCount > 0 && (
                    <Badge
                      variant="outline"
                      className="h-6 gap-1 px-2 text-[11px]"
                    >
                      <Pin className="h-3 w-3" />
                      {pinnedCount} pinned
                    </Badge>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* Sticky Toolbar */}
        <div className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-lg supports-[backdrop-filter]:bg-background/60">
          <div className="container mx-auto px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-xs">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search announcements..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 pr-9 pl-9"
                />
                {search && (
                  <button
                    onClick={() => setSearch("")}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1 rounded-full border bg-muted/40 p-1">
                {TYPE_FILTERS.map((filter) => {
                  const count = typeCounts[filter.value] ?? 0
                  const isActive = typeFilter === filter.value

                  return (
                    <button
                      key={filter.value}
                      onClick={() => setTypeFilter(filter.value)}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-medium transition-all sm:px-3 sm:py-1.5 sm:text-sm",
                        isActive
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {filter.label}
                      {count > 0 && (
                        <span
                          className={cn(
                            "ml-1 text-[10px]",
                            isActive
                              ? "text-muted-foreground"
                              : "text-muted-foreground/60"
                          )}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {/* Loading */}
          {loading && (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="rounded-2xl border bg-card p-5">
                  <div className="flex gap-4">
                    <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-3">
                      <div className="flex gap-2">
                        <Skeleton className="h-5 w-20 rounded-full" />
                        <Skeleton className="h-5 w-16 rounded-full" />
                      </div>
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-5/6" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <Card className="border-destructive/30 bg-destructive/5">
              <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                  <AlertCircle className="h-6 w-6 text-destructive" />
                </div>
                <h3 className="text-base font-semibold">
                  Something went wrong
                </h3>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {error}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Empty */}
          {!loading && !error && filtered.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                  <Megaphone className="h-7 w-7 text-muted-foreground/60" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold">
                    {announcements.length === 0
                      ? "No announcements yet"
                      : "No matching announcements"}
                  </h3>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    {announcements.length === 0
                      ? "Check back later for updates."
                      : "Try adjusting your search or filters."}
                  </p>
                </div>
                {announcements.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch("")
                      setTypeFilter("all")
                    }}
                  >
                    Clear filters
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {!loading && !error && filtered.length > 0 && (
            <>
              <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Showing{" "}
                  <span className="font-medium text-foreground">
                    {filtered.length}
                  </span>{" "}
                  {filtered.length === 1 ? "announcement" : "announcements"}
                  {search && (
                    <>
                      {" "}
                      for{" "}
                      <span className="font-medium text-foreground">
                        "{search}"
                      </span>
                    </>
                  )}
                </p>
              </div>

              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filtered.map((announcement, index) => {
                    const config =
                      TYPE_CONFIG[announcement.type] ?? TYPE_CONFIG.general
                    const Icon = config.icon

                    return (
                      <motion.div
                        key={announcement.id}
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{
                          delay: Math.min(index * 0.04, 0.3),
                          duration: 0.35,
                          ease: [0.22, 1, 0.36, 1],
                        }}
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
                            "group relative cursor-pointer overflow-hidden rounded-2xl transition-all duration-300",
                            "hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-xl",
                            "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none",
                            config.glow,
                            announcement.is_pinned &&
                              "border-primary/40 bg-primary/[0.02]"
                          )}
                        >
                          {/* Left accent bar */}
                          <div
                            className={cn(
                              "absolute inset-y-0 left-0 w-1 opacity-60 transition-opacity group-hover:opacity-100",
                              config.accent
                            )}
                          />

                          <CardContent className="p-5 sm:p-6">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                              {/* Icon */}
                              <div
                                className={cn(
                                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                                  config.badge
                                )}
                              >
                                <Icon className="h-5 w-5" />
                              </div>

                              {/* Body */}
                              <div className="min-w-0 flex-1">
                                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "h-5 gap-1 px-2 text-[10px] font-medium",
                                      config.badge
                                    )}
                                  >
                                    {config.label}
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

                                <h2 className="mb-2 text-base leading-snug font-semibold tracking-tight text-foreground sm:text-lg">
                                  {announcement.title}
                                </h2>

                                <p className="line-clamp-2 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
                                  {announcement.content}
                                </p>

                                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1.5">
                                    <CalendarIcon className="h-3.5 w-3.5" />
                                    <span>
                                      {formatDate(announcement.publish_date)}
                                    </span>
                                  </div>

                                  {announcement.expiry_date && (
                                    <div className="flex items-center gap-1.5">
                                      <Clock className="h-3.5 w-3.5" />
                                      <span>
                                        Expires{" "}
                                        {formatRelative(
                                          announcement.expiry_date
                                        )}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              </div>
            </>
          )}

          {/* Pagination */}
          {!loading && !error && meta && meta.last_page > 1 && (
            <div className="flex flex-col items-stretch gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground sm:justify-start">
                <span className="hidden sm:inline">
                  Showing{" "}
                  <span className="font-medium text-foreground tabular-nums">
                    {((meta.current_page - 1) * meta.per_page + 1)}–{" "}
                    {Math.min(meta.current_page * meta.per_page, meta.total)}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium text-foreground tabular-nums">
                    {meta.total}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={meta.current_page === 1}
                  onClick={() => setPage(meta.current_page - 1)}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                {Array.from(
                  { length: meta.last_page },
                  (_, i) => i + 1
                ).map((p) => (
                  <Button
                    key={p}
                    variant={p === meta.current_page ? "default" : "outline"}
                    size="icon"
                    className="h-8 w-8 text-xs tabular-nums"
                    onClick={() => setPage(p)}
                    aria-label={`Go to page ${p}`}
                    aria-current={p === meta.current_page ? "page" : undefined}
                  >
                    {p}
                  </Button>
                ))}

                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={meta.current_page === meta.last_page}
                  onClick={() => setPage(meta.current_page + 1)}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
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

  const config = TYPE_CONFIG[announcement.type] ?? TYPE_CONFIG.general
  const Icon = config.icon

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
                config.badge
              )}
            >
              <Icon className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn("h-5 px-2 text-[10px]", config.badge)}
                >
                  {config.label}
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
