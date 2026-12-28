import { createMiddleware } from "@tanstack/react-start"
import { ApiError } from "@workspace/core/errors/api-error"

import { auth } from "./instance.server"
import { refuseOtherUser } from "./other-user.server"
import { signInAgain } from "./sign-in-again.server"

export const sessionMiddleware = createMiddleware().server(async ({ next }) =>
  next({ context: { session: await auth.load() } })
)

export const optionalUser = createMiddleware({ type: "function" })
  .middleware([sessionMiddleware])
  .server(async ({ next, context: { session } }) => {
    if (session && session !== "unavailable") refuseOtherUser(session)
    return next()
  })

export const requireStaff = createMiddleware({ type: "function" })
  .middleware([optionalUser])
  .server(async ({ next, context: { session } }) => {
    if (session === "unavailable") throw new ApiError(503)
    if (!session) throw signInAgain()
    return next({ context: { user: session } })
  })

const noStore = { "Cache-Control": "private, no-store" }

export const staffRoute = createMiddleware()
  .middleware([sessionMiddleware])
  .server(({ next, context: { session } }) => {
    if (session === "unavailable") {
      return Response.json(
        { code: "unavailable" },
        { status: 503, headers: noStore }
      )
    }
    if (!session) {
      return Response.json(
        { code: "signed_out" },
        { status: 401, headers: noStore }
      )
    }
    return next({ context: { user: session } })
  })

export const requireOwner = createMiddleware({ type: "function" })
  .middleware([requireStaff])
  .server(async ({ next, context: { user } }) => {
    if (user.role !== "owner") {
      throw new ApiError(403, { code: "role_required", fields: ["owner"] })
    }
    return next()
  })
