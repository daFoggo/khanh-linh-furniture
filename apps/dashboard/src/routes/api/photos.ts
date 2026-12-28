import { createFileRoute } from "@tanstack/react-router"
import { staffRoute } from "@workspace/auth/session"
import { db } from "@workspace/db/instance"
import { storePhoto } from "@workspace/db/photos"

import { dataDir } from "@/env.server"
import { createPhotoUploadHandler } from "@/lib/photo-upload.server"

const receivePhoto = createPhotoUploadHandler({
  store: (bytes) => storePhoto(db, dataDir, bytes),
})

export const Route = createFileRoute("/api/photos")({
  server: {
    middleware: [staffRoute],
    handlers: {
      POST: ({ request }) => receivePhoto(request),
    },
  },
})
