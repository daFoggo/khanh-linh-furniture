import { createFileRoute } from "@tanstack/react-router"

import { renderQuickView } from "@/features/product/components/quick-view"
import { SavedPage } from "@/features/saved/components/saved-page"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_shop/da-luu")({
  head: () => ({ meta: [{ title: m.saved_title() }] }),
  component: Saved,
})

function Saved() {
  return <SavedPage quickView={renderQuickView} />
}
