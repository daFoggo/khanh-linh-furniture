import { createFileRoute } from "@tanstack/react-router"

import { PostFormPage } from "@/features/posts/components/post-form-page"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/posts/new")({
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({ meta: [{ title: m.posts_new_title() }] }),
  component: () => <PostFormPage />,
})
