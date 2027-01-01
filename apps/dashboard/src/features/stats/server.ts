import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import type { VisitRange } from "@workspace/db/visit"
import { countWatching, readVisits } from "@workspace/db/visits"

export function readStats(range: VisitRange) {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => readVisits(db, range, new Date()))
}

export function readWatching() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => countWatching(db, new Date()))
}
