import { IconChevronLeft, IconInfoCircle } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { ButtonLink } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"

import { EntryPage } from "@/components/entry-page"
import { env } from "@/env"
import { m } from "@/paraglide/messages"
import { PasswordForm } from "./password-form"

export function LoginPage({
  returnTo,
  error,
}: {
  returnTo: string
  error: "ended" | undefined
}) {
  return (
    <EntryPage
      back={
        <ButtonLink variant="ghost" size="sm" render={<Link to="/" />}>
          <IconChevronLeft aria-hidden="true" data-icon="inline-start" />
          {m.home_link()}
        </ButtonLink>
      }
      title={m.login_title()}
      lead={env.VITE_APP_TITLE}
    >
      <FieldGroup>
        {error === "ended" && (
          <Alert role="note">
            <IconInfoCircle aria-hidden="true" />
            <AlertDescription>{m.login_ended()}</AlertDescription>
          </Alert>
        )}
        <noscript>
          <Alert role="note">
            <IconInfoCircle aria-hidden="true" />
            <AlertDescription>{m.login_no_script()}</AlertDescription>
          </Alert>
        </noscript>
        <PasswordForm returnTo={returnTo} />
      </FieldGroup>
    </EntryPage>
  )
}
