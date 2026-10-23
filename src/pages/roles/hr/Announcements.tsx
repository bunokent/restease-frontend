import { useEffect, useState, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  Search,
  Megaphone,
  Gift,
  RefreshCw,
  Calendar as CalendarIcon,
  Pin,
  Clock,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { getActiveAnnouncements } from "@/services/announcement.service"
import type { Announcement } from "@/types/announcement.type"
import { cn } from "@/lib/utils"

/* ─────────────────────────────────────────────
   Config & Helpers
   ───────────────────────────────────────────── */

const TYPE_ICONS = {
  general: Megaphone,
  special_offer: Gift,
  update: RefreshCw,
  event: CalendarIcon,
} as const

const TYPE_COLORS = {
  general: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  special_offer: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  update: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  event: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
} as const

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })

export default function HRAnnouncements() {
  const navigate = useNavigate()
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [activeFilter, setActiveFilter] = useState("all")

  /* ─────────── Fetch Data ─────────── */
  useEffect(() => {
    const load = async () => {
      try {
        const response = await getActiveAnnouncements()
        const list = response?.data?.announcements ?? []
        
        // Sort: pinned first, then newest
        const sorted = [...list].sort((a, b) => {
          if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
          return new Date(b.publish_date).getTime() - new Date(a.publish_date).getTime()
        })
        
        setAnnouncements(sorted)
      } catch (error) {
        console.error("Failed to load announcements", error)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  /* ─────────── Derived State (Counts & Filters) ─────────── */
  const counts = useMemo(() => {
    return {
      all: announcements.length,
      general: announcements.filter((a) => a.type === "general").length,
      special_offer: announcements.filter((a) => a.type === "special_offer").length,
      update: announcements.filter((a) => a.type === "update").length,
      event: announcements.filter((a) => a.type === "event").length,
    }
  }, [announcements])

  const pinnedCount = useMemo(() => 
    announcements.filter((a) => a.is_pinned).length
  , [announcements])

  const filters = [
    { id: "all", label: "All", count: counts.all },
    { id: "general", label: "General", count: counts.general },
    { id: "special_offer", label: "Offers", count: counts.special_offer },
    { id: "update", label: "Updates", count: counts.update },
    { id: "event", label: "Events", count: counts.event },
  ]

  const filtered = useMemo(() => {
    return announcements.filter((a) => {
      const matchesSearch = 
        a.title.toLowerCase().includes(search.toLowerCase()) || 
        a.content.toLowerCase().includes(search.toLowerCase())
      const matchesFilter = activeFilter === "all" || a.type === activeFilter
      return matchesSearch && matchesFilter
    })
  }, [announcements, search, activeFilter])

  /* ─────────── Render ─────────── */
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-5">
      {/* Header */}
      <div>
        <Button 
          variant="ghost" 
          size="sm" 
          className="-ml-3 mb-3 cursor-pointer text-muted-foreground hover:text-foreground" 
          onClick={() => navigate("/hr/dashboard")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Announcements</h1>
            <p className="mt-1 text-muted-foreground">
              Latest news, updates, and events from St. William Funeral Homes.
            </p>
          </div>
          
          {/* Top Right Stats */}
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1.5 px-3 py-1 bg-background">
              <Megaphone className="h-3.5 w-3.5" />
              {counts.all} active
            </Badge>
            <Badge variant="outline" className="gap-1.5 px-3 py-1 bg-background">
              <Pin className="h-3.5 w-3.5" />
              {pinnedCount} pinned
            </Badge>
          </div>
        </div>
      </div>

      {/* Controls: Search & Filter Pills */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pt-2 border-t">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search announcements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background"
          />
        </div>

        {/* 
            FIXED: 
            - Removed "flex-wrap" so it never breaks into two rows.
            - Added "overflow-x-auto" so if the screen is tiny, you can scroll it.
            - Added "shrink-0" to the container so the search bar shrinks first. 
        */}
        <div className="flex items-center gap-1 rounded-full border bg-muted/40 p-1 overflow-x-auto max-w-full shrink-0">
          {filters.map((f) => (
            <Button
              key={f.id}
              variant="ghost"
              size="sm"
              onClick={() => setActiveFilter(f.id)}
              className={cn(
                // Added "shrink-0" to the button and "font-medium" to the base classes 
                // so the text width doesn't change/jump when it becomes active.
                "cursor-pointer h-8 rounded-full px-3 text-xs transition-colors shrink-0 font-medium",
                activeFilter === f.id 
                  ? "bg-background shadow-sm text-foreground" 
                  : "text-muted-foreground hover:text-foreground hover:bg-transparent"
              )}
            >
              {f.label}
              <span className={cn(
                "ml-1.5 text-[10px]",
                activeFilter === f.id ? "text-foreground" : "text-muted-foreground/70"
              )}>
                {f.count}
              </span>
            </Button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm text-muted-foreground mb-4">
          Showing {filtered.length} announcement{filtered.length !== 1 ? 's' : ''}
        </p>

        {/* List */}
        <div className="space-y-4">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-40 w-full rounded-xl" />
            ))
          ) : filtered.length === 0 ? (
            <Card className="py-16 text-center border-dashed">
              <CardContent>
                <Megaphone className="mx-auto h-12 w-12 text-muted-foreground/30" />
                <h3 className="mt-4 text-lg font-semibold">No announcements found</h3>
                <p className="text-sm text-muted-foreground">
                  {search || activeFilter !== "all" 
                    ? "Try adjusting your search or filters." 
                    : "There are currently no active announcements."}
                </p>
              </CardContent>
            </Card>
          ) : (
            filtered.map((announcement) => {
              const Icon = TYPE_ICONS[announcement.type] ?? Megaphone
              const colorClass = TYPE_COLORS[announcement.type] ?? TYPE_COLORS.general

              return (
                <Card 
                  key={announcement.id} 
                  className={cn(
                    "transition-all hover:shadow-md border-l-4 overflow-hidden",
                    announcement.is_pinned 
                      ? "border-l-blue-500 bg-blue-500/[0.02]" 
                      : "border-l-transparent"
                  )}
                >
                  <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5">
                    {/* Icon Box */}
                    <div className={cn("hidden sm:flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border", colorClass)}>
                      <Icon className="h-6 w-6" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className={cn("h-5 px-2 text-[10px] capitalize", colorClass)}>
                          {announcement.type.replace('_', ' ')}
                        </Badge>
                        {announcement.is_pinned && (
                          <Badge className="h-5 gap-1 px-2 text-[10px] bg-blue-600 hover:bg-blue-700 text-white">
                            <Pin className="h-2.5 w-2.5" /> Pinned
                          </Badge>
                        )}
                        {announcement.is_global && (
                          <Badge variant="secondary" className="h-5 px-2 text-[10px] text-muted-foreground">
                            Everyone
                          </Badge>
                        )}
                      </div>

                      <div>
                        <h3 className="text-lg font-bold text-foreground">
                          {announcement.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                          {announcement.content}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground pt-2">
                        <span className="flex items-center gap-1.5">
                          <CalendarIcon className="h-3.5 w-3.5" />
                          {formatDate(announcement.publish_date)}
                        </span>
                        {announcement.expiry_date && (
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            Expires {formatDate(announcement.expiry_date)}
                          </span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}