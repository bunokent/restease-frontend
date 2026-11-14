/**
 * Case and client pages (plus the case wake schedule) are shared by admin and
 * frontdesk, but each role mounts them under its own prefix
 * (/admin/cases vs /frontdesk/cases). A notification stores a single link, so
 * resolve the shared prefix to the viewer's active role before navigating.
 * This also keeps older notifications openable after a role switch.
 *
 * Manufacturing notifications (carpenter / painter / designer job links) are
 * role-specific on the backend. When an admin clicks one, there is no
 * /carpenter/* or /painter/* route in the admin router, so we redirect them
 * to the admin manufacturing page (/admin/caskets) instead of a 404.
 */
const SHARED_ROLES = new Set(["admin", "frontdesk"])
const SHARED_RESOURCES = new Set(["cases", "clients", "wake-schedule"])

// Manufacturing roles whose notification links are role-specific on the backend.
const MANUFACTURING_ROLES = new Set(["carpenter", "painter", "designer"])

export function resolveNotificationLink(
  link: string | undefined,
  activeRole: string | undefined,
): string | undefined {
  if (!link) return link

  const role = activeRole?.toLowerCase()
  if (!role) return link

  // Admin: redirect manufacturing / role-specific links to the admin
  // manufacturing page so clicking a carpenter / painter / designer
  // notification does not 404.
  if (role === "admin") {
    const match = /^\/([^/?#]+)\/([^/?#]+)(.*)$/.exec(link)
    if (match) {
      const [, linkRole, resource] = match
      if (
        MANUFACTURING_ROLES.has(linkRole.toLowerCase()) ||
        (linkRole.toLowerCase() === "admin" &&
          resource.toLowerCase() === "manufacturing")
      ) {
        return "/admin/caskets"
      }
    }
  }

  // Existing shared-role logic for cases, clients, wake-schedule
  // (admin <-> frontdesk prefix remapping).
  if (!SHARED_ROLES.has(role)) return link

  const match2 = /^\/([^/?#]+)\/([^/?#]+)(.*)$/.exec(link)
  if (!match2) return link

  const [, linkRole, resource, rest] = match2
  if (
    !SHARED_ROLES.has(linkRole.toLowerCase()) ||
    !SHARED_RESOURCES.has(resource.toLowerCase())
  ) {
    return link
  }

  return `/${role}/${resource}${rest}`
}
