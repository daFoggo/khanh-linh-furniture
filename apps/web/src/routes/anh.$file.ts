import { createFileRoute } from "@tanstack/react-router"
import { setResponseHeader } from "@tanstack/react-start/server"

import { photoStore } from "@/env.server"
import { servePhoto } from "@/lib/serve-photo.server"

async function answer(file: string, method: "GET" | "HEAD", url: string) {
  const response = await servePhoto(photoStore, file, method, url)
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
