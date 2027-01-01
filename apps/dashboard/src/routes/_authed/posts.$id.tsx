import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { ApiError } from "@workspace/core/errors/api-error"

import { PostFormPage } from "@/features/posts/components/post-form-page"
import { postDetailQuery } from "@/features/posts/queries"
import { postIdSchema } from "@/features/posts/schemas"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/posts/$id")({
  loader: async ({ context, params }) => {
    const parsed = postIdSchema.safeParse({
      id: /^[1-9]\d*$/.test(params.id) ? Number(params.id) : 0,
    })
    if (!parsed.success) throw notFound()
    const { id } = parsed.data
    try {
      await context.queryClient.query(postDetailQuery(id))
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw notFound()
      throw error
    }
    return { id }
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({ meta: [{ title: m.posts_edit_title() }] }),
  component: Page,
})

function Page() {
  const { id } = Route.useLoaderData()
  const { data } = useSuspenseQuery(postDetailQuery(id))
  return <PostFormPage key={data.id} detail={data} />
}
