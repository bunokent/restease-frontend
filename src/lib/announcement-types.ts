import { Megaphone, Gift, RefreshCw, Calendar as CalendarIcon } from "lucide-react"

export const ANNOUNCEMENT_TYPE_CONFIG = {
  general: {
    icon: Megaphone,
    label: "General",
    accent: "bg-blue-500",
    badge: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20",
    glow: "group-hover:shadow-blue-500/10",
  },
  special_offer: {
    icon: Gift,
    label: "Special Offer",
    accent: "bg-purple-500",
    badge: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20",
    glow: "group-hover:shadow-purple-500/10",
  },
  update: {
    icon: RefreshCw,
    label: "Update",
    accent: "bg-amber-500",
    badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
    glow: "group-hover:shadow-amber-500/10",
  },
  event: {
    icon: CalendarIcon,
    label: "Event",
    accent: "bg-emerald-500",
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    glow: "group-hover:shadow-emerald-500/10",
  },
} as const

export type AnnouncementType = keyof typeof ANNOUNCEMENT_TYPE_CONFIG

export const getTypeConfig = (type: string) =>
  ANNOUNCEMENT_TYPE_CONFIG[type as AnnouncementType] ?? ANNOUNCEMENT_TYPE_CONFIG.general
