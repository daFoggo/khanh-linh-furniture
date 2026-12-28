import { createServerFn } from "@tanstack/react-start"
import { ApiError } from "@workspace/core/errors/api-error"

import { auth } from "./instance.server"
import { optionalUser, sessionMiddleware } from "./session"
import { signInAgain } from "./sign-in-again.server"

export const getCurrentUser = createServerFn({ method: "GET" })
  .middleware([sessionMiddleware])
  .handler(({ context: { session } }) => {
    if (session === "unavailable") throw new ApiError(503)
    return session
  })

export const getSignedInUser = createServerFn({ method: "GET" })
  .middleware([sessionMiddleware])
  .handler(({ context: { session } }) => {
    if (session === "unavailable") throw new ApiError(503)
    if (!session) throw signInAgain()
    return session
  })

export const signOut = createServerFn({ method: "POST" })
  .middleware([optionalUser])
  .handler(() => auth.signOut())
