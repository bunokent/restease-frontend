import { useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getAnnouncements } from "@/services/announcement.service"
import type { Announcement } from "@/types/announcement.types"
import AnnouncementsGrid from "@/components/announcements/AnnouncementsGrid"

const PropertyCustodianAnnouncementsIndex = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")

  useEffect(() => {
    const fetchAnnouncements = async () => {
      setLoading(true)
      try {
        const response = await getAnnouncements()
        if (response?.data?.announcements) {
          // Custodians only see active announcements
          const visible = response.data.announcements.filter(
            (a) => a.status === "active"
          )
          setAnnouncements(visible)
        }
      } catch (error) {
        console.error("Failed to fetch announcements:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchAnnouncements()
  }, [])

  const filtered = useMemo(() => {
    return announcements
      .filter((a) => {
        const q = search.toLowerCase()
        const matchesSearch =
          (a.title ?? "").toLowerCase().includes(q) ||
          (a.content ?? "").toLowerCase().includes(q)

        const matchesType = typeFilter === "all" || a.type === typeFilter

        return matchesSearch && matchesType
      })
      .sort((a, b) => {
        if (a.is_pinned && !b.is_pinned) return -1
        if (!a.is_pinned && b.is_pinned) return 1
        return (
          new Date(b.publish_date).getTime() -
          new Date(a.publish_date).getTime()
        )
      })
  }, [announcements, search, typeFilter])

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Announcements</h1>
        <p className="text-sm text-muted-foreground">
          Stay up to date with the latest updates
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search announcements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="general">General</SelectItem>
            <SelectItem value="special_offer">Special Offer</SelectItem>
            <SelectItem value="update">Update</SelectItem>
            <SelectItem value="event">Event</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      <AnnouncementsGrid
        announcements={filtered}
        loading={loading}
        emptyMessage="No announcements found"
        emptySubmessage={
          search || typeFilter !== "all"
            ? "Try adjusting your filters"
            : "There's nothing here yet — check back later"
        }
        skeletonCount={6}
      />
    </div>
  )
}

export default PropertyCustodianAnnouncementsIndex
