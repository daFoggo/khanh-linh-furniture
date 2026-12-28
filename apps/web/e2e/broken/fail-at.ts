import { createIsomorphicFn } from "@tanstack/react-start"
import { getRequest } from "@tanstack/react-start/server"

const readCookies = createIsomorphicFn()
  .server(() => getRequest().headers.get("Cookie") ?? "")
  .client(() => document.cookie)

export function failAt(place: string) {
  if (readCookies().split("; ").includes(`fail=${place}`)) {
    throw Object.assign(
      new Error(`secret of ${place}`),
      place === "database" ? { code: "ECONNREFUSED" } : undefined
    )
  }
}
