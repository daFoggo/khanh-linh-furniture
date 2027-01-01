import { createFileRoute } from "@tanstack/react-router"
import { setResponseHeader } from "@tanstack/react-start/server"
import { db } from "@workspace/db/instance"
import { isKnownPhoto } from "@workspace/db/photo-meta"

import { photoStore } from "@/env.server"
import { servePhoto } from "@/lib/serve-photo.server"

const isKnown = (file: string) => isKnownPhoto(db, file)

async function answer(file: string, method: "GET" | "HEAD", url: string) {
  const response = await servePhoto(photoStore, file, method, url, isKnown)
  const cache = response.headers.get("Cache-Control")
  if (cache) setResponseHeader("Cache-Control", cache)
  return response
}

export const Route = createFileRoute("/anh/$file")({
  server: {
    handlers: {
      GET: ({ params, request }) => answer(params.file, "GET", request.url),
      HEAD: ({ params, request }) => answer(params.file, "HEAD", request.url),
    },
  },
})
