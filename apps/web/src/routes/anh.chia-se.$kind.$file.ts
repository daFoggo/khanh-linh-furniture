import { createFileRoute } from "@tanstack/react-router"
import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import { readShareSource } from "@workspace/db/share-source"

import { photoStore } from "@/env.server"
import { drawShareImage } from "@/lib/draw-share-image.server"
import { serveShareImages } from "@/lib/serve-share-image.server"

const serve = serveShareImages({
  readSource: (kind, slug) =>
    orUnavailable(() => readShareSource(db, kind, slug, new Date())),
  draw: (source) => drawShareImage(source, photoStore.readPhoto),
})

async function answer(...request: Parameters<typeof serve>) {
  const response = await serve(...request)
  const cache = response.headers.get("Cache-Control")
  if (cache) setResponseHeader("Cache-Control", cache)
  return response
}

export const Route = createFileRoute("/anh/chia-se/$kind/$file")({
  server: {
    handlers: {
      GET: ({ params, request }) =>
        answer(params.kind, params.file, "GET", request.url),
      HEAD: ({ params, request }) =>
        answer(params.kind, params.file, "HEAD", request.url),
    },
  },
})
