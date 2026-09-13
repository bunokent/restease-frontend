import React, { useState, useEffect } from "react"
import { Plus, Search } from "lucide-react"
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
} from "@/types/announcement.types"
import AnnouncementsGrid from "@/components/announcements/AnnouncementsGrid"
import AnnouncementFormDialog from "@/components/announcements/AnnouncementFormDialog"

const AnnouncementsIndex = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [selectedId, setSelectedId] = useState<string | number | null>(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showFormDialog, setShowFormDialog] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] = useState(null)

  // Fetch announcements
  const fetchAnnouncements = async () => {
    setLoading(true)
    try {
      const response = await getAnnouncements()
      if (response?.data?.announcements) {
        setAnnouncements(response.data.announcements)
      }
    } catch (error) {
      console.error("Failed to fetch announcements:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnnouncements()
  }, [])

  // useEffect(() => {
  //   if (announcements.length > 0) {
  //     console.log(
  //       "Announcement statuses:",
  //       announcements.map((a) => a.status)
  //     )
  //     console.log("Unique statuses:", [
  //       ...new Set(announcements.map((a) => a.status)),
  //     ])
  //   }
  // }, [announcements])

  // Handle delete
  const handleDelete = async () => {
    if (!selectedId) return
    try {
      await deleteAnnouncement(selectedId)
      setShowDeleteDialog(false)
      setSelectedId(null)
      fetchAnnouncements()
    } catch (error) {
      console.error("Failed to delete:", error)
    }
  }

  // Handle edit
  const handleEdit = (id: string | number) => {
    const target = announcements.find((a) => a.id === id)
    if (!target) return
    setEditingAnnouncement(target)
    setShowFormDialog(true)
  }

  // Handle delete confirmation
  const handleDeleteClick = (id: string | number) => {
    setSelectedId(id)
    setShowDeleteDialog(true)
  }

  // create/update submit
  const handleSubmit = async (
    data: CreateAnnouncementRequest | UpdateAnnouncementRequest
  ) => {
    try {
      if (editingAnnouncement) {
        await updateAnnouncement(editingAnnouncement.id, data)
      } else {
        await createAnnouncement(data as CreateAnnouncementRequest)
      }
      setShowFormDialog(false)
      setEditingAnnouncement(null)
      fetchAnnouncements()
    } catch (error) {
      console.error("Failed to save announcement:", error)
    }
  }

  // Filter announcements
  const filteredAnnouncements = announcements
    .filter((a) => {
      const matchesSearch =
        a.title.toLowerCase().includes(search.toLowerCase()) ||
        a.content.toLowerCase().includes(search.toLowerCase())

      // Case-insensitive status matching
      const matchesStatus =
        !statusFilter || a.status.toLowerCase() === statusFilter.toLowerCase()

      return matchesSearch && matchesStatus
    })
    .sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1
      if (!a.is_pinned && b.is_pinned) return 1
      const dateA = new Date(a.publish_date).getTime()
      const dateB = new Date(b.publish_date).getTime()
      return dateB - dateA
    })

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Announcements</h1>
          <p className="text-sm text-gray-500">Manage your announcements</p>
        </div>
        <Button onClick={() => setShowFormDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Announcement
        </Button>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search announcements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            console.log("Select changed to:", value)
            setStatusFilter(value)
          }}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Status</SelectItem>
            <SelectItem value="Draft">Draft</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Announcements Grid */}
      <AnnouncementsGrid
        announcements={filteredAnnouncements}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
        emptyMessage="No announcements found"
        emptySubmessage={
          search || statusFilter
            ? "Try adjusting your filters"
            : "Create your first announcement"
        }
        skeletonCount={3}
      />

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
        open={showFormDialog}
        onOpenChange={setShowFormDialog}
        announcement={editingAnnouncement}
        onSubmit={handleSubmit}
      />
    </div>
  )
}

export default AnnouncementsIndex
