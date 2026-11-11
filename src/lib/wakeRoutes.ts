import { useAuth } from "@/contexts/AuthContext"

/**
 * The wake schedule board is shared by three roles, each mounted under its own
 * prefix. These helpers let the shared board/detail pages link to the right
 * place and decide whether the signed-in role may record equipment.
 */
const BASE_BY_ROLE: Record<string, string> = {
  admin: "/admin/wake-schedule",
  frontdesk: "/frontdesk/wake-schedule",
  property_custodian: "/pc/wake-schedule",
}

export const useWakeBasePath = (): string => {
  const { user } = useAuth()
  return BASE_BY_ROLE[user?.active_role ?? ""] ?? "/admin/wake-schedule"
}

/**
 * Only the frontdesk and property custodian record equipment movements — the
 * admin's role on the board is to view.
 */
export const useCanRecordEquipment = (): boolean => {
  const { user } = useAuth()
  return (
    user?.active_role === "frontdesk" ||
    user?.active_role === "property_custodian"
  )
}

/**
 * Editing case data (deceased profile + internment) from the shared wake
 * schedule is an admin-only action; frontdesk and property custodian work
 * the board view-only.
 */
export const useCanEditCase = (): boolean => {
  const { user } = useAuth()
  return user?.active_role === "admin" || user?.active_role === "frontdesk"
}

/**
 * Assigning a driver and vehicle to an interment is allowed for admin
 * and frontdesk — the same roles that can edit case data.
 */
export const useCanAssignInterment = (): boolean => {
  const { user } = useAuth()
  return user?.active_role === "admin" || user?.active_role === "frontdesk"
}
