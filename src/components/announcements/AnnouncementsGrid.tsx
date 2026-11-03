import React, { useState } from "react"
import {
  Edit,
  Trash2,
  Pin,
  Calendar,
  Clock,
  Megaphone,
  Globe,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import type { Announcement } from "@/types/announcement.type"
import { cn } from "@/lib/utils"
import { getTypeConfig } from "@/lib/announcement-types"

interface AnnouncementsGridProps {
  announcements: Announcement[]
  loading?: boolean
  onEdit?: (id: string | number) => void
  onDelete?: (id: string | number) => void
  emptyMessage?: string
  emptySubmessage?: string
  skeletonCount?: number
}

/** "hr_personnel" -> "Hr Personnel" (mirrors the repo's status-label helper). */
const formatRoleName = (name: string) =>
  name.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())

const AnnouncementsGrid: React.FC<AnnouncementsGridProps> = ({
  announcements,
  loading = false,
  onEdit,
  onDelete,
  emptyMessage = "No announcements",
  emptySubmessage = "Create your first announcement",
  skeletonCount = 3,
}) => {
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<Announcement | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)

  // Get status badge color with proper handling
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      draft: "bg-secondary text-secondary-foreground",
      active: "bg-primary/10 text-primary",
      archived: "bg-destructive/10 text-destructive",
    }

    const normalizedStatus = status?.toLowerCase() || ""
    return colors[normalizedStatus] || colors.draft
  }

  // Audience label: Everyone if global, otherwise role names (truncated)
  const getAudienceLabel = (announcement: Announcement): string => {
    if (announcement.is_global) return "Everyone"
    const names = announcement.roles?.map((r) => r.name) ?? []
    if (names.length === 0) return "No roles targeted"
    if (names.length <= 3) return names.join(", ")
    return `${names.slice(0, 3).join(", ")} +${names.length - 3} more`
  }

  // Format date
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  // Format date with time
  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  // Handle card click
  const handleCardClick = (announcement: Announcement) => {
    setSelectedAnnouncement(announcement)
    setShowDetailModal(true)
  }

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-1">
        {[...Array(skeletonCount)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-16 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (announcements.length === 0) {
    return (
      <Card className="py-12 text-center">
        <CardContent>
          <Megaphone className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold">{emptyMessage}</h3>
          <p className="text-sm text-muted-foreground">{emptySubmessage}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-1">
        {announcements.map((announcement) => {
          const config = getTypeConfig(announcement.type)

          return (
            <Card
              key={announcement.id}
              className={cn(
                "relative cursor-pointer overflow-hidden transition-all hover:scale-[1.02] hover:shadow-md",
                config.glow,
                announcement.is_pinned && "border-primary/40"
              )}
              onClick={() => handleCardClick(announcement)}
            >
              {announcement.is_pinned && (
                <div className="absolute top-2 right-2">
                  <Pin className="h-4 w-4 text-primary" />
                </div>
              )}
              {/* Left accent bar colored by type */}
              <div
                className={cn(
                  "absolute inset-y-0 left-0 w-1.5 opacity-70 transition-opacity group-hover:opacity-100",
                  config.accent
                )}
              />
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge
                      className={getStatusColor(announcement.status_label)}
                    >
                      {announcement.status_label}
                    </Badge>
                    <Badge
                      className={cn(
                        "h-5 gap-1 px-2 text-[10px] font-medium",
                        config.badge
                      )}
                    >
                      {announcement.type_label}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="h-5 gap-1 px-2 text-[10px] text-muted-foreground"
                    >
                      <Users className="mr-1 h-3 w-3" />
                      {getAudienceLabel(announcement)}
                    </Badge>
                  </div>
                  <div
                    className="flex gap-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {onEdit && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(announcement.id)}
                        className="h-8 w-8"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                    {onDelete && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(announcement.id)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
                <CardTitle className="mt-2 line-clamp-1">
                  {announcement.title}
                </CardTitle>
                <CardDescription className="line-clamp-2">
                  {announcement.content}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(announcement.publish_date)}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDate(announcement.expiry_date)}
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="!fixed !top-1/2 !left-1/2 !max-h-[80vh] !w-[60vw] !max-w-none !-translate-x-1/2 !-translate-y-1/2 border-border bg-background !p-0">
          <div className="flex h-full max-h-[80vh] flex-col">
            {/* Header */}
            <div className="flex-shrink-0 border-b p-6 pr-16">
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold">
                  {selectedAnnouncement?.title}
                </DialogTitle>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedAnnouncement?.is_pinned && (
                    <Badge variant="default" className="gap-1">
                      <Pin className="h-3 w-3" />
                      Pinned
                    </Badge>
                  )}
                  <Badge
                    className={getStatusColor(
                      selectedAnnouncement?.status_label || ""
                    )}
                  >
                    {selectedAnnouncement?.status_label}
                  </Badge>
                  {selectedAnnouncement && (
                    <Badge
                      className={cn(
                        "h-5 gap-1 px-2 text-[10px] font-medium",
                        getTypeConfig(selectedAnnouncement.type).badge
                      )}
                    >
                      {selectedAnnouncement.type_label}
                    </Badge>
                  )}
                  {selectedAnnouncement && (
                    <Badge
                      variant="outline"
                      className="h-5 gap-1 px-2 text-[10px] text-muted-foreground"
                    >
                      <Users className="mr-1 h-3 w-3" />
                      {getAudienceLabel(selectedAnnouncement)}
                    </Badge>
                  )}
                </div>
              </DialogHeader>
            </div>

            {/* Scrollable Content */}
            <ScrollArea className="flex-1 px-6 py-4">
              <div className="space-y-6">
                {/* Full Content */}
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-muted-foreground">
                    Description
                  </h4>
                  <p className="text-base leading-relaxed whitespace-pre-wrap">
                    {selectedAnnouncement?.content}
                  </p>
                </div>

                <Separator />

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <h4 className="mb-1.5 text-sm font-semibold text-muted-foreground">
                      Publish Date
                    </h4>
                    <p className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {selectedAnnouncement?.publish_date &&
                        formatDateTime(selectedAnnouncement.publish_date)}
                    </p>
                  </div>
                  <div>
                    <h4 className="mb-1.5 text-sm font-semibold text-muted-foreground">
                      Expiry Date
                    </h4>
                    <p className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      {selectedAnnouncement?.expiry_date &&
                        formatDateTime(selectedAnnouncement.expiry_date)}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Visibility */}
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-muted-foreground">
                    Visibility
                  </h4>
                  {selectedAnnouncement?.is_global ? (
                    <p className="flex items-center gap-1.5 text-base">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                      Everyone
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        Specific roles
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedAnnouncement?.roles?.length ? (
                          selectedAnnouncement.roles.map((role) => (
                            <Badge key={role.id} variant="secondary">
                              {formatRoleName(role.name)}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            No roles targeted
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Additional Info if available */}
                {selectedAnnouncement?.created_at && (
                  <>
                    <Separator />
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p>
                        Created:{" "}
                        {formatDateTime(selectedAnnouncement.created_at)}
                      </p>
                      {selectedAnnouncement?.updated_at &&
                        selectedAnnouncement.updated_at !==
                          selectedAnnouncement.created_at && (
                          <p>
                            Last updated:{" "}
                            {formatDateTime(selectedAnnouncement.updated_at)}
                          </p>
                        )}
                    </div>
                  </>
                )}
              </div>
            </ScrollArea>

            {/* Footer */}
            <div className="flex-shrink-0 border-t bg-muted/30 p-6">
              <div className="flex justify-end gap-3">
                {onEdit && selectedAnnouncement && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowDetailModal(false)
                      onEdit(selectedAnnouncement.id)
                    }}
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </Button>
                )}
                {onDelete && selectedAnnouncement && (
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setShowDetailModal(false)
                      onDelete(selectedAnnouncement.id)
                    }}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                )}
                <Button onClick={() => setShowDetailModal(false)}>Close</Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default AnnouncementsGrid
