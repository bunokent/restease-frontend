import AnnouncementPortal from "@/components/announcements/AnnouncementPortal"

// HR does not manage announcements (that stays with admin/frontdesk), so this
// page is a read-only feed of the active announcements HR is allowed to see.
export default function HRAnnouncements() {
  return <AnnouncementPortal />
}
