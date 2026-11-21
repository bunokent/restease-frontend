// components/announcements/AnnouncementsManager.tsx
import { useCallback, useEffect, useState } from "react"
import {
  Plus,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import AnnouncementsGrid from "@/components/announcements/AnnouncementsGrid"
import AnnouncementFormDialog from "@/components/announcements/AnnouncementFormDialog"
import {
  getAnnouncements,
  deleteAnnouncement,
  createAnnouncement,
  updateAnnouncement,
} from "@/services/announcement.service"
import type {
  Announcement,
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
} from "@/types/announcement.type"
import { cn } from "@/lib/utils"

const STATUS_FILTERS = [
  { value: "all", label: "All Status" },
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
] as const

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"]

/**
 * Shared announcement management surface (create/edit/delete + filters).
 * Reused by both the admin and frontdesk portals.
 */
const AnnouncementsManager = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState<{
    current_page: number
    last_page: number
    per_page: number
    total: number
  } | null>(null)
  const [selectedId, setSelectedId] = useState<string | number | null>(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showFormDialog, setShowFormDialog] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] =
    useState<Announcement | null>(null)
  // Bumped every time a create/edit session starts. Applied as the dialog's
  // React key so the form body is remounted with fresh state on each open
  // (and never re-keyed while the dialog is closing).
  const [formKey, setFormKey] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  const fetchAnnouncements = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      try {
        // Filters are sent to the backend so pagination counts and results
        // reflect the filtered set (the backend paginates server-side).
        const status = statusFilter === "all" ? undefined : statusFilter
        const response = await getAnnouncements({
          page,
          search: search || undefined,
          status,
          sort_by: "created_at",
          sort_order: "desc",
        })
        const list = response?.data?.announcements ?? []

        const sorted = [...list].sort((a, b) => {
          if (a.is_pinned && !b.is_pinned) return -1
          if (!a.is_pinned && b.is_pinned) return 1
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
        })

        setAnnouncements(sorted)
        // `meta` is nested under `data` in the API envelope.
        setMeta(response?.data?.meta ?? null)
      } catch (error) {
        const axiosError = error as AxiosError<{ message?: string }>
        toast.error(
          axiosError.response?.data?.message ?? "Failed to load announcements"
        )
        setAnnouncements([])
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [page, search, statusFilter]
  )

  useEffect(() => {
    // Initial load. State is only touched after the request resolves, which
    // keeps this out of the set-state-in-effect lint rule's crosshairs.
    const load = async () => {
      try {
        const status = statusFilter === "all" ? undefined : statusFilter
        const response = await getAnnouncements({
          page,
          search: search || undefined,
          status,
          sort_by: "created_at",
          sort_order: "desc",
        })
        const list = response?.data?.announcements ?? []

        const sorted = [...list].sort((a, b) => {
          if (a.is_pinned && !b.is_pinned) return -1
          if (!a.is_pinned && b.is_pinned) return 1
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
        })

        setAnnouncements(sorted)
        // `meta` is nested under `data` in the API envelope.
        setMeta(response?.data?.meta ?? null)
      } catch (error) {
        const axiosError = error as AxiosError<{ message?: string }>
        toast.error(
          axiosError.response?.data?.message ?? "Failed to load announcements"
        )
        setAnnouncements([])
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [page, search, statusFilter])

  const handleCreateClick = () => {
    setEditingAnnouncement(null)
    setFormKey((key) => key + 1)
    setShowFormDialog(true)
  }

  const handleEdit = (id: string | number) => {
    const target = announcements.find((a) => a.id === id)
    if (!target) return
    setEditingAnnouncement(target)
    setFormKey((key) => key + 1)
    setShowFormDialog(true)
  }

  const handleDeleteClick = (id: string | number) => {
    setSelectedId(id)
    setShowDeleteDialog(true)
  }

  const handleDelete = async () => {
    if (!selectedId) return
    try {
      await deleteAnnouncement(selectedId)
      toast.success("Announcement deleted")
      setShowDeleteDialog(false)
      setSelectedId(null)
      await fetchAnnouncements(true)
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message ?? "Failed to delete announcement"
      )
    }
  }

  // Errors are re-thrown so the form dialog can surface backend validation
  // messages inline.
  const handleSubmit = async (
    data: CreateAnnouncementRequest | UpdateAnnouncementRequest
  ) => {
    setSubmitting(true)
    try {
      if (editingAnnouncement) {
        await updateAnnouncement(editingAnnouncement.id, data)
        toast.success("Announcement updated")
      } else {
        await createAnnouncement(data as CreateAnnouncementRequest)
        toast.success("Announcement created")
      }
      setShowFormDialog(false)
      // `editingAnnouncement` is intentionally left intact until the next
      // create/edit starts, so closing the dialog never re-renders the form
      // body mid-transition.
      await fetchAnnouncements(true)
    } finally {
      setSubmitting(false)
    }
  }

  // `announcements` is already filtered and sorted by the backend; the client
  // sort below keeps pinned items on top in case the backend order ever changes.
  const sortedAnnouncements = [...announcements].sort((a, b) => {
    if (a.is_pinned && !b.is_pinned) return -1
    if (!a.is_pinned && b.is_pinned) return 1
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Announcements
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Plus className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Announcements
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Manage your announcements
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => void fetchAnnouncements()}
              disabled={loading}
              aria-label="Refresh announcements"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
            <Button onClick={handleCreateClick}>
              <Plus className="h-4 w-4" />
              New Announcement
            </Button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search announcements..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter((value as StatusFilter | null) ?? "all")
            setPage(1)
          }}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Announcements Grid */}
      <AnnouncementsGrid
        announcements={sortedAnnouncements}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
        emptyMessage="No announcements found"
        emptySubmessage={
          search || statusFilter !== "all"
            ? "Try adjusting your filters"
            : "Create your first announcement"
        }
        skeletonCount={3}
      />

      {/* Pagination */}
      {!loading && meta && meta.last_page > 1 && (
        <div className="mt-6 flex flex-col items-stretch gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground sm:justify-start">
            <span className="hidden sm:inline">
              Showing{" "}
              <span className="font-medium text-foreground tabular-nums">
                {(meta.current_page - 1) * meta.per_page + 1}–{" "}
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

            {Array.from({ length: meta.last_page }, (_, i) => i + 1).map(
              (p) => (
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
              )
            )}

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

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Announcement</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create/Edit Dialog */}
      <AnnouncementFormDialog
        key={formKey}
        open={showFormDialog}
        onOpenChange={setShowFormDialog}
        announcement={editingAnnouncement}
        onSubmit={handleSubmit}
        loading={submitting}
      />
    </div>
  )
}

export default AnnouncementsManager
