import { createFileRoute } from "@tanstack/react-router"

import { FaqsPage } from "@/features/faqs/components/faqs-page"
import { faqsQuery } from "@/features/faqs/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/faqs")({
  loader: async ({ context }) => {
    await context.queryClient.query(faqsQuery)
  },
  head: () => ({ meta: [{ title: m.faqs_title() }] }),
  component: FaqsPage,
})
