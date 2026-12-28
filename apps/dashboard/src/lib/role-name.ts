import type { Role } from "@workspace/db/user"

import { m } from "@/paraglide/messages"

export const roleName = (role: Role) =>
  role === "owner" ? m.role_owner() : m.role_staff()
