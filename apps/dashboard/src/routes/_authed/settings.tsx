import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/features/settings/components/settings-page"
import { settingsQuery } from "@/features/settings/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/settings")({
  loader: async ({ context }) => {
    await context.queryClient.query(settingsQuery)
  },
  head: () => ({ meta: [{ title: m.settings_title() }] }),
  component: SettingsPage,
})
