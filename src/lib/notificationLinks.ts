/**
 * Case and client pages (plus the case wake schedule) are shared by admin and
 * frontdesk, but each role mounts them under its own prefix
 * (/admin/cases vs /frontdesk/cases). A notification stores a single link, so
 * resolve the shared prefix to the viewer's active role before navigating.
 * This also keeps older notifications openable after a role switch.
 */
const SHARED_ROLES = new Set(["admin", "frontdesk"])
const SHARED_RESOURCES = new Set(["cases", "clients", "wake-schedule"])

export function resolveNotificationLink(
  link: string | undefined,
  activeRole: string | undefined,
): string | undefined {
  if (!link) return link

  const role = activeRole?.toLowerCase()
  if (!role || !SHARED_ROLES.has(role)) return link

  const match = /^\/([^/?#]+)\/([^/?#]+)(.*)$/.exec(link)
  if (!match) return link

  const [, linkRole, resource, rest] = match
  if (
    !SHARED_ROLES.has(linkRole.toLowerCase()) ||
    !SHARED_RESOURCES.has(resource.toLowerCase())
  ) {
    return link
  }

  return `/${role}/${resource}${rest}`
}
