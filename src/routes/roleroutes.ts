export const ROLE_ROUTES: Record<string, string> = {
  admin: "/admin",
  hr_personnel: "/hr",
  property_custodian: "/pc",
  frontdesk: "/frontdesk",
  driver: "/driver",
  rider: "/rider",
  embalmer: "/embalmer",
  painter: "/painter",
  designer: "/designer",
  carpenter: "/carpenter",
  client: "/client",
}

export type RoleName = keyof typeof ROLE_ROUTES
