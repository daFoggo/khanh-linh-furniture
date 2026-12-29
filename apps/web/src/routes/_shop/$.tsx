import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/_shop/$")({
  loader: () => {
    throw notFound()
  },
})
