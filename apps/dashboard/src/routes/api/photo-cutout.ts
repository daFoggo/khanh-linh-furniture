import { createFileRoute } from "@tanstack/react-router"
import { staffRoute } from "@workspace/auth/session"
import { db } from "@workspace/db/instance"
import { cutoutPhoto } from "@workspace/db/photos"

import { cutoutConfig, photoStore } from "@/env.server"
import {
  createCutoutHandler,
  createHttpCutoutRemover,
} from "@/lib/cutout.server"

const removeBackground = cutoutConfig
  ? createHttpCutoutRemover(cutoutConfig)
  : undefined

const handleCutout = createCutoutHandler({
  configured: removeBackground !== undefined,
  cutout: ({ photoId, crop, signal }) =>
    removeBackground
      ? cutoutPhoto(db, photoStore, { photoId, crop, removeBackground, signal })
      : Promise.resolve({ error: "cutout-failed" }),
})

export const Route = createFileRoute("/api/photo-cutout")({
  server: {
    middleware: [staffRoute],
    handlers: {
      POST: ({ request }) => handleCutout(request),
    },
  },
})
