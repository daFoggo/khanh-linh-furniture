import { createFileRoute } from "@tanstack/react-router"
import { auth } from "@workspace/auth/instance"
import { siteOrigin } from "@workspace/core/request/site-origin"
import { db } from "@workspace/db/instance"

import { createVisitHandler } from "@/lib/receive-visit.server"

const receiveVisit = createVisitHandler({
  db,
  ownHost: new URL(siteOrigin()).host,
  readAddress: auth.readAddress,
  isSignedIn: async () => (await auth.load()) !== null,
})

export const Route = createFileRoute("/api/visit")({
  server: {
    handlers: { POST: ({ request }) => receiveVisit(request) },
  },
})
