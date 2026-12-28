import { createFileRoute } from "@tanstack/react-router"

import { PasswordPage } from "@/features/password/components/password-page"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/password")({
  head: () => ({ meta: [{ title: m.password_title() }] }),
  component: PasswordPage,
})
