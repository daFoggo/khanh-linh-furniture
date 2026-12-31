import type { SearchSchemaInput } from "@tanstack/react-router"
import { safeReturnTo } from "@workspace/auth/return-to"

export type LoginSearch = { redirect?: string; error?: "ended" }

export const readLoginSearch = ({
  redirect,
  error,
}: LoginSearch & SearchSchemaInput): LoginSearch => ({
  redirect:
    redirect === undefined
      ? undefined
      : typeof redirect === "string"
        ? safeReturnTo(redirect)
        : "/",
  error: error === "ended" ? error : undefined,
})
